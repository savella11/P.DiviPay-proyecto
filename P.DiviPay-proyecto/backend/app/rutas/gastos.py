from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.modelos import Usuario, Grupo, Gasto, GastoParticipante, Pago
from datetime import datetime
from decimal import Decimal

gastos_bp = Blueprint('gastos', __name__)

@gastos_bp.route('/grupo/<int:grupo_id>', methods=['GET'])
@jwt_required()
def obtener_gastos_grupo(grupo_id):
    """Obtiene todos los gastos de un grupo"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        gastos = Gasto.query.filter_by(grupo_id=grupo_id).order_by(Gasto.fecha_gasto.desc()).all()
        
        return jsonify({
            'gastos': [gasto.to_dict() for gasto in gastos]
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@gastos_bp.route('/', methods=['POST'])
@jwt_required()
def crear_gasto():
    """Crea un nuevo gasto en un grupo"""
    try:
        usuario_id = int(get_jwt_identity())
        datos = request.get_json()
        
        # Validar campos requeridos
        campos_requeridos = ['descripcion', 'monto_total', 'grupo_id', 'participantes']
        for campo in campos_requeridos:
            if campo not in datos:
                return jsonify({'error': f'El campo {campo} es requerido'}), 400
        
        grupo = Grupo.query.get(datos['grupo_id'])
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        # Validar monto total
        try:
            monto_total = Decimal(str(datos['monto_total']))
            if monto_total <= 0:
                return jsonify({'error': 'El monto total debe ser mayor a 0'}), 400
        except:
            return jsonify({'error': 'Monto total inválido'}), 400
        
        # Validar participantes
        participantes_data = datos['participantes']
        if not participantes_data or len(participantes_data) == 0:
            return jsonify({'error': 'Debe haber al menos un participante'}), 400
        
        # Verificar que la suma de porcentajes sea 100%
        suma_porcentajes = sum(float(p.get('porcentaje', 0)) for p in participantes_data)
        if abs(suma_porcentajes - 100.0) > 0.01:  # Permitir pequeña diferencia por redondeo
            return jsonify({'error': 'La suma de porcentajes debe ser 100%'}), 400
        
        # Verificar que todos los participantes sean miembros del grupo
        ids_miembros = [m.id for m in grupo.miembros]
        for participante in participantes_data:
            if participante.get('usuario_id') not in ids_miembros:
                return jsonify({'error': 'Todos los participantes deben ser miembros del grupo'}), 400
        
        # Crear el gasto
        fecha_gasto = datetime.utcnow().date()
        if 'fecha_gasto' in datos and datos['fecha_gasto']:
            try:
                fecha_gasto = datetime.strptime(datos['fecha_gasto'], '%Y-%m-%d').date()
            except ValueError:
                pass  # Usar fecha actual si hay error en el formato
        
        nuevo_gasto = Gasto(
            descripcion=datos['descripcion'],
            monto=monto_total,
            fecha_gasto=fecha_gasto,
            categoria=datos.get('categoria'),
            pagado_por_id=usuario_id,
            grupo_id=datos['grupo_id']
        )
        
        db.session.add(nuevo_gasto)
        db.session.flush()  # Para obtener el ID del gasto
        
        # Crear participantes del gasto
        for participante_data in participantes_data:
            porcentaje = Decimal(str(participante_data['porcentaje']))
            monto_debe = (monto_total * porcentaje / 100).quantize(Decimal('0.01'))
            
            participante = GastoParticipante(
                gasto_id=nuevo_gasto.id,
                usuario_id=participante_data['usuario_id'],
                porcentaje=porcentaje,
                monto_asignado=monto_debe
            )
            
            db.session.add(participante)
        
        db.session.commit()
        
        print(f"DEBUG - Gasto creado exitosamente con ID: {nuevo_gasto.id}")
        print(f"DEBUG - Gasto pertenece al grupo: {nuevo_gasto.grupo_id}")
        print(f"DEBUG - Participantes del gasto: {len(nuevo_gasto.participantes)}")
        
        return jsonify({
            'mensaje': 'Gasto creado exitosamente',
            'gasto': nuevo_gasto.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@gastos_bp.route('/<int:gasto_id>', methods=['GET'])
@jwt_required()
def obtener_gasto(gasto_id):
    """Obtiene información detallada de un gasto con participantes"""
    try:
        usuario_id = int(get_jwt_identity())
        print(f"DEBUG obtener_gasto - Usuario: {usuario_id}, Gasto: {gasto_id}")
        
        gasto = Gasto.query.get(gasto_id)
        
        if not gasto:
            print(f"DEBUG - Gasto {gasto_id} no encontrado en la base de datos")
            return jsonify({'error': 'Gasto no encontrado'}), 404
        
        print(f"DEBUG - Gasto encontrado: {gasto.descripcion}, Grupo: {gasto.grupo_id}")
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        print(f"DEBUG - Usuario encontrado: {usuario.correo if usuario else 'None'}")
        
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        # Debug: verificar miembros del grupo
        miembros_ids = [m.id for m in gasto.grupo.miembros]
        print(f"DEBUG - Miembros del grupo {gasto.grupo_id}: {miembros_ids}")
        print(f"DEBUG - Usuario {usuario_id} es miembro? {usuario_id in miembros_ids}")
        
        if usuario not in gasto.grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este gasto'}), 403
        
        # Obtener información del gasto
        gasto_data = {
            'id': gasto.id,
            'descripcion': gasto.descripcion,
            'monto': float(gasto.monto),
            'categoria': gasto.categoria,
            'fecha_gasto': gasto.fecha_gasto.isoformat(),
            'grupo_id': gasto.grupo_id,
            'grupo_nombre': gasto.grupo.nombre,
            'pagado_por_id': gasto.pagado_por_id,
            'pagado_por_nombre': f"{gasto.pagado_por.primer_nombre} {gasto.pagado_por.primer_apellido}",
            'fecha_creacion': gasto.fecha_creacion.isoformat()
        }
        
        # Obtener participantes con información de pagos
        participantes_data = []
        for participante in gasto.participantes:
            # Calcular si ha pagado completamente
            total_pagado = sum(float(pago.monto) for pago in participante.pagos if pago.estado == 'confirmado')
            pagado = total_pagado >= float(participante.monto_asignado)
            
            participante_data = {
                'id': participante.id,
                'usuario_id': participante.usuario_id,
                'usuario_nombre': f"{participante.usuario.primer_nombre} {participante.usuario.primer_apellido}",
                'porcentaje': float(participante.porcentaje),
                'monto_asignado': float(participante.monto_asignado),
                'pagado': pagado,
                'total_pagado': total_pagado
            }
            participantes_data.append(participante_data)
        
        return jsonify({
            'gasto': gasto_data,
            'participantes': participantes_data
        }), 200
        
    except Exception as e:
        print(f"Error al obtener gasto: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@gastos_bp.route('/<int:gasto_id>', methods=['DELETE'])
@jwt_required()
def eliminar_gasto(gasto_id):
    """Elimina un gasto (solo el creador)"""
    try:
        usuario_id = int(get_jwt_identity())
        gasto = Gasto.query.get(gasto_id)
        
        if not gasto:
            return jsonify({'error': 'Gasto no encontrado'}), 404
        
        # Solo el creador del gasto (quien lo pagó) puede eliminarlo
        if gasto.pagado_por_id != usuario_id:
            return jsonify({'error': 'Solo quien pagó el gasto puede eliminarlo'}), 403
        
        # Verificar si hay pagos confirmados asociados
        pagos_confirmados = db.session.query(Pago).join(GastoParticipante).filter(
            GastoParticipante.gasto_id == gasto_id,
            Pago.estado == 'confirmado'
        ).first()
        
        if pagos_confirmados:
            return jsonify({'error': 'No se puede eliminar el gasto porque ya tiene pagos confirmados'}), 400
        
        # Eliminar el gasto (las participaciones se eliminan automáticamente por cascade)
        db.session.delete(gasto)
        db.session.commit()
        
        return jsonify({'mensaje': 'Gasto eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Error al eliminar gasto: {str(e)}")
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@gastos_bp.route('/mis-gastos', methods=['GET'])
@jwt_required()
def obtener_mis_gastos():
    """Obtiene los gastos donde el usuario actual participa"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Obtener participaciones del usuario
        participaciones = GastoParticipante.query.filter_by(usuario_id=usuario_id).all()
        
        gastos_info = []
        for participacion in participaciones:
            gasto_dict = participacion.gasto.to_dict()
            gasto_dict['mi_participacion'] = {
                'porcentaje': float(participacion.porcentaje),
                'monto_asignado': float(participacion.monto_asignado),
                'monto_debe': float(participacion.monto_asignado),  # Alias para compatibilidad
                'pagado': participacion.pagado
            }
            gastos_info.append(gasto_dict)
        
        return jsonify({'gastos': gastos_info}), 200
        
    except Exception as e:
        print(f"Error en obtener_mis_gastos: {str(e)}")
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@gastos_bp.route('/resumen/<int:grupo_id>', methods=['GET'])
@jwt_required()
def obtener_resumen_grupo(grupo_id):
    """Obtiene resumen de gastos y saldos del grupo"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        # Calcular totales por usuario
        resumen_usuarios = {}
        
        for miembro in grupo.miembros:
            resumen_usuarios[miembro.id] = {
                'usuario': miembro.to_dict(),
                'total_debe': 0,
                'total_pagado': 0,
                'saldo': 0
            }
        
        # Calcular deudas de cada participación
        gastos = Gasto.query.filter_by(grupo_id=grupo_id).all()
        
        for gasto in gastos:
            for participante in gasto.participantes:
                if participante.usuario_id in resumen_usuarios:
                    resumen_usuarios[participante.usuario_id]['total_debe'] += float(participante.monto_debe)
                    
                    # Sumar pagos realizados
                    total_pagos = sum(float(pago.monto_pagado) for pago in participante.pagos if pago.estado == 'confirmado')
                    resumen_usuarios[participante.usuario_id]['total_pagado'] += total_pagos
        
        # Calcular saldos
        for usuario_info in resumen_usuarios.values():
            usuario_info['saldo'] = usuario_info['total_pagado'] - usuario_info['total_debe']
        
        # Estadísticas generales
        total_gastos = sum(float(gasto.monto_total) for gasto in gastos)
        
        return jsonify({
            'resumen_usuarios': list(resumen_usuarios.values()),
            'total_gastos': total_gastos,
            'cantidad_gastos': len(gastos)
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@gastos_bp.route('/categorias', methods=['GET'])
@jwt_required()
def obtener_categorias():
    """Obtiene lista de categorías predefinidas para gastos"""
    categorias = [
        'Alimentación',
        'Transporte',
        'Alojamiento',
        'Entretenimiento',
        'Compras',
        'Servicios',
        'Salud',
        'Educación',
        'Viajes',
        'Otro'
    ]
    
    return jsonify({'categorias': categorias}), 200

@gastos_bp.route('/<int:gasto_id>/pagos', methods=['GET'])
@jwt_required()
def obtener_pagos_gasto(gasto_id):
    """Obtiene todos los pagos asociados a un gasto específico"""
    try:
        usuario_id = int(get_jwt_identity())
        gasto = Gasto.query.get(gasto_id)
        
        if not gasto:
            return jsonify({'error': 'Gasto no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        if usuario not in gasto.grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este gasto'}), 403
        
        # Obtener todos los pagos del gasto de forma más simple y robusta
        pagos_resultado = []
        
        # Iterar sobre participantes del gasto
        for participante in gasto.participantes:
            # Obtener pagos de cada participante
            for pago in participante.pagos:
                try:
                    pago_data = {
                        'id': pago.id,
                        'monto': float(pago.monto),
                        'fecha_pago': pago.fecha_pago.isoformat() if pago.fecha_pago else None,
                        'fecha_confirmacion': pago.fecha_confirmacion.isoformat() if pago.fecha_confirmacion else None,
                        'numero_referencia': pago.numero_referencia,
                        'notas': pago.notas,
                        'estado': pago.estado,
                        'participante_id': participante.id,
                        'usuario_id': participante.usuario_id,
                        'usuario_nombre': f"{participante.usuario.primer_nombre} {participante.usuario.primer_apellido}" if participante.usuario else 'Usuario eliminado',
                        'porcentaje': float(participante.porcentaje),
                        'monto_asignado': float(participante.monto_asignado)
                    }
                    pagos_resultado.append(pago_data)
                except Exception as inner_e:
                    print(f"Error procesando pago {pago.id}: {str(inner_e)}")
                    continue
        
        # Ordenar por fecha de pago descendente
        pagos_resultado.sort(key=lambda x: x['fecha_pago'] or '1900-01-01', reverse=True)
        
        return jsonify({'pagos': pagos_resultado}), 200
        
    except Exception as e:
        print(f"Error al obtener pagos del gasto: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@gastos_bp.route('/<int:gasto_id>', methods=['PUT'])
@jwt_required()
def actualizar_gasto(gasto_id):
    """Actualiza un gasto existente (solo el creador)"""
    try:
        usuario_id = int(get_jwt_identity())
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No se enviaron datos'}), 400
        
        gasto = Gasto.query.get(gasto_id)
        
        if not gasto:
            return jsonify({'error': 'Gasto no encontrado'}), 404
        
        # Solo el creador del gasto (quien lo pagó) puede editarlo
        if gasto.pagado_por_id != usuario_id:
            return jsonify({'error': 'Solo quien pagó el gasto puede editarlo'}), 403
        
        # Verificar si hay pagos confirmados (no se puede editar si ya hay pagos confirmados)
        pagos_confirmados = db.session.query(Pago).join(GastoParticipante).filter(
            GastoParticipante.gasto_id == gasto_id,
            Pago.estado == 'confirmado'
        ).first()
        
        if pagos_confirmados:
            return jsonify({'error': 'No se puede editar el gasto porque ya tiene pagos confirmados'}), 400
        
        # Actualizar campos básicos
        if 'descripcion' in data:
            gasto.descripcion = data['descripcion'].strip()
        
        if 'categoria' in data:
            gasto.categoria = data['categoria'].strip()
        
        if 'fecha' in data:
            try:
                gasto.fecha = datetime.fromisoformat(data['fecha'].replace('Z', '+00:00'))
            except ValueError:
                return jsonify({'error': 'Formato de fecha inválido'}), 400
        
        if 'notas' in data:
            gasto.notas = data['notas'].strip() if data['notas'] else None
        
        # Si se cambia el monto o la distribución, recalcular participaciones
        if 'monto_total' in data or 'participantes' in data:
            if 'monto_total' in data:
                try:
                    nuevo_monto = Decimal(str(data['monto_total']))
                    if nuevo_monto <= 0:
                        return jsonify({'error': 'El monto debe ser mayor a 0'}), 400
                    gasto.monto_total = nuevo_monto
                except (ValueError, TypeError):
                    return jsonify({'error': 'Monto inválido'}), 400
            
            # Si se proporcionan nuevos participantes, actualizar distribución
            if 'participantes' in data:
                # Eliminar participaciones existentes que no tienen pagos
                for participacion in gasto.participantes:
                    if not participacion.pagos or all(p.estado == 'pendiente' for p in participacion.pagos):
                        db.session.delete(participacion)
                
                db.session.flush()  # Asegurar que las eliminaciones se procesan
                
                # Crear nuevas participaciones
                total_porcentaje = 0
                participantes_data = data['participantes']
                
                for participante_data in participantes_data:
                    usuario_participante = Usuario.query.get(participante_data['usuario_id'])
                    if not usuario_participante:
                        return jsonify({'error': f'Usuario {participante_data["usuario_id"]} no encontrado'}), 400
                    
                    if usuario_participante not in gasto.grupo.miembros:
                        return jsonify({'error': f'El usuario {usuario_participante.nombre} no es miembro del grupo'}), 400
                    
                    porcentaje = Decimal(str(participante_data['porcentaje']))
                    total_porcentaje += porcentaje
                    
                    # Verificar si ya existe una participación (con pagos confirmados)
                    participacion_existente = GastoParticipante.query.filter_by(
                        gasto_id=gasto_id,
                        usuario_id=participante_data['usuario_id']
                    ).first()
                    
                    if participacion_existente:
                        # Actualizar participación existente
                        participacion_existente.porcentaje = porcentaje
                        participacion_existente.monto_asignado = (gasto.monto_total * porcentaje) / 100
                        participacion_existente.monto_debe = participacion_existente.monto_asignado
                    else:
                        # Crear nueva participación
                        monto_asignado = (gasto.monto_total * porcentaje) / 100
                        nueva_participacion = GastoParticipante(
                            gasto_id=gasto.id,
                            usuario_id=participante_data['usuario_id'],
                            porcentaje=porcentaje,
                            monto_asignado=monto_asignado,
                            monto_debe=monto_asignado
                        )
                        db.session.add(nueva_participacion)
                
                if abs(total_porcentaje - 100) > 0.01:
                    return jsonify({'error': 'Los porcentajes deben sumar 100%'}), 400
            else:
                # Solo actualizar montos basados en el nuevo monto total
                for participacion in gasto.participantes:
                    participacion.monto_asignado = (gasto.monto_total * participacion.porcentaje) / 100
                    # Solo actualizar monto_debe si no hay pagos confirmados
                    if not any(p.estado == 'confirmado' for p in participacion.pagos):
                        participacion.monto_debe = participacion.monto_asignado
        
        db.session.commit()
        
        # Devolver el gasto actualizado
        gasto_actualizado = Gasto.query.get(gasto_id)
        return jsonify({
            'mensaje': 'Gasto actualizado exitosamente',
            'gasto': gasto_actualizado.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Error al actualizar gasto: {str(e)}")
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500