from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.modelos import Usuario, Gasto, GastoParticipante, Pago
from datetime import datetime
from decimal import Decimal

pagos_bp = Blueprint('pagos', __name__)

@pagos_bp.route('/', methods=['POST'])
@jwt_required()
def registrar_pago():
    """Registra un nuevo pago"""
    try:
        usuario_id = int(get_jwt_identity())
        datos = request.get_json()
        
        # Validar campos requeridos
        if 'participante_id' not in datos or 'monto' not in datos:
            return jsonify({'error': 'participante_id y monto son requeridos'}), 400
        
        participante = GastoParticipante.query.get(datos['participante_id'])
        if not participante:
            return jsonify({'error': 'Participante no encontrado'}), 404
        
        # Verificar que el usuario sea el dueño de esta participación
        if participante.usuario_id != usuario_id:
            return jsonify({'error': 'No puedes crear pagos para otros usuarios'}), 403
        
        # Validar monto
        try:
            monto_pagado = Decimal(str(datos['monto']))
            if monto_pagado <= 0:
                return jsonify({'error': 'El monto debe ser mayor a 0'}), 400
        except:
            return jsonify({'error': 'Monto inválido'}), 400
        
        # Verificar que no exceda lo que debe
        total_pagos_existentes = sum(
            float(pago.monto) for pago in participante.pagos 
            if pago.estado in ['confirmado', 'pendiente']
        )
        
        if float(monto_pagado) + total_pagos_existentes > float(participante.monto_asignado):
            return jsonify({'error': 'El monto total de pagos excede lo que debes'}), 400
        
        # Crear el pago
        nuevo_pago = Pago(
            participante_id=datos['participante_id'],
            monto=monto_pagado,
            numero_referencia=datos.get('numero_referencia'),
            notas=datos.get('notas'),
            estado='pendiente'
        )
        
        db.session.add(nuevo_pago)
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Pago registrado exitosamente',
            'pago': {
                'id': nuevo_pago.id,
                'monto': float(nuevo_pago.monto),
                'fecha_pago': nuevo_pago.fecha_pago.isoformat(),
                'numero_referencia': nuevo_pago.numero_referencia,
                'notas': nuevo_pago.notas,
                'estado': nuevo_pago.estado
            }
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"Error al registrar pago: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@pagos_bp.route('/participante/<int:participante_id>', methods=['POST'])
@jwt_required()
def crear_pago(participante_id):
    """Crea un nuevo pago para una participación en gasto"""
    try:
        usuario_id = int(get_jwt_identity())
        datos = request.get_json()
        
        # Validar campos requeridos
        if not datos.get('monto') or not datos.get('numero_referencia'):
            return jsonify({'error': 'Monto y número de referencia son requeridos'}), 400
        
        participante = GastoParticipante.query.get(participante_id)
        if not participante:
            return jsonify({'error': 'Participante no encontrado'}), 404
        
        # Verificar que el usuario sea el dueño de esta participación
        if participante.usuario_id != usuario_id:
            return jsonify({'error': 'No puedes crear pagos para otros usuarios'}), 403
        
        # Validar monto
        try:
            monto_pagado = Decimal(str(datos['monto']))
            if monto_pagado <= 0:
                return jsonify({'error': 'El monto debe ser mayor a 0'}), 400
        except:
            return jsonify({'error': 'Monto inválido'}), 400
        
        # Verificar que no exceda lo que debe
        total_pagos_existentes = sum(
            float(pago.monto) for pago in participante.pagos 
            if pago.estado in ['confirmado', 'pendiente']
        )
        
        if float(monto_pagado) + total_pagos_existentes > float(participante.monto_asignado):
            return jsonify({'error': 'El monto total de pagos excede lo que debes'}), 400
        
        # Crear el pago
        nuevo_pago = Pago(
            participante_id=participante_id,
            monto=monto_pagado,
            numero_referencia=datos['numero_referencia'],
            notas=datos.get('notas'),
            estado='pendiente'  # Por defecto pendiente hasta confirmación
        )
        
        db.session.add(nuevo_pago)
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Pago registrado exitosamente',
            'pago': nuevo_pago.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/mis-pagos', methods=['GET'])
@jwt_required()
def obtener_mis_pagos():
    """Obtiene todos los pagos del usuario actual"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Obtener pagos del usuario a través de sus participaciones
        pagos = db.session.query(Pago).join(GastoParticipante).filter(
            GastoParticipante.usuario_id == usuario_id
        ).order_by(Pago.fecha_pago.desc()).all()
        
        pagos_info = []
        for pago in pagos:
            pago_dict = pago.to_dict()
            # Agregar información del gasto
            participante = pago.gasto_participante
            gasto = participante.gasto
            
            pago_dict['gasto_info'] = {
                'titulo': gasto.descripcion,  # Corregir campo
                'grupo_nombre': gasto.grupo.nombre,
                'monto_total_gasto': float(gasto.monto_total),
                'monto_debe': float(participante.monto_debe),
                'porcentaje': float(participante.porcentaje)
            }
            
            pagos_info.append(pago_dict)
        
        return jsonify({'pagos': pagos_info}), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/grupo/<int:grupo_id>', methods=['GET'])
@jwt_required()
def obtener_pagos_grupo(grupo_id):
    """Obtiene todos los pagos de un grupo (solo para miembros del grupo)"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Verificar que el usuario sea miembro del grupo
        from app.modelos import Grupo
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        # Obtener todos los gastos del grupo y sus pagos
        gastos = Gasto.query.filter_by(grupo_id=grupo_id).all()
        
        pagos_info = []
        for gasto in gastos:
            for participante in gasto.participantes:
                for pago in participante.pagos:
                    pago_dict = pago.to_dict()
                    pago_dict['gasto_info'] = {
                        'descripcion': gasto.descripcion,  # Corregir campo
                        'monto_debe': float(participante.monto_debe),
                        'porcentaje': float(participante.porcentaje)
                    }
                    pago_dict['usuario_info'] = participante.usuario.to_dict()
                    pagos_info.append(pago_dict)
        
        # Ordenar por fecha de pago descendente
        pagos_info.sort(key=lambda x: x['fecha_pago'], reverse=True)
        
        return jsonify({'pagos': pagos_info}), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/<int:pago_id>/confirmar', methods=['PUT'])
@jwt_required()
def confirmar_pago(pago_id):
    """Confirma un pago (el creador del grupo o quien pagó el gasto pueden hacerlo)"""
    try:
        usuario_id = int(get_jwt_identity())
        pago = Pago.query.get(pago_id)
        
        if not pago:
            return jsonify({'error': 'Pago no encontrado'}), 404
        
        # Verificar que el usuario sea el creador del grupo del gasto O el pagador del gasto
        gasto = pago.gasto_participante.gasto
        
        es_creador_grupo = gasto.grupo.creador_id == usuario_id
        es_pagador_gasto = gasto.pagado_por_id == usuario_id
        
        if not (es_creador_grupo or es_pagador_gasto):
            return jsonify({'error': 'Solo el creador del grupo o quien pagó el gasto pueden confirmar pagos'}), 403
        
        if pago.estado == 'confirmado':
            return jsonify({'mensaje': 'El pago ya está confirmado'}), 200
        
        pago.estado = 'confirmado'
        pago.fecha_confirmacion = datetime.utcnow()  # Agregar fecha de confirmación
        
        # Verificar si con este pago se completa la deuda del participante
        participante = pago.gasto_participante
        total_pagos_confirmados = sum(
            float(p.monto) for p in participante.pagos 
            if p.estado == 'confirmado'
        )
        
        if total_pagos_confirmados >= float(participante.monto_debe):
            participante.pagado = True
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Pago confirmado exitosamente',
            'pago': pago.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/<int:pago_id>/rechazar', methods=['PUT'])
@jwt_required()
def rechazar_pago(pago_id):
    """Rechaza un pago (solo el creador del grupo puede hacerlo)"""
    try:
        usuario_id = int(get_jwt_identity())
        datos = request.get_json()
        
        pago = Pago.query.get(pago_id)
        
        if not pago:
            return jsonify({'error': 'Pago no encontrado'}), 404
        
        # Verificar que el usuario sea el creador del grupo del gasto
        gasto = pago.gasto_participante.gasto
        
        if gasto.grupo.creador_id != usuario_id:
            return jsonify({'error': 'Solo el creador del grupo puede rechazar pagos'}), 403
        
        if pago.estado == 'rechazado':
            return jsonify({'mensaje': 'El pago ya está rechazado'}), 200
        
        pago.estado = 'rechazado'
        pago.notas = datos.get('motivo_rechazo', pago.notas)
        
        # Asegurar que el participante no esté marcado como pagado
        participante = pago.gasto_participante
        total_pagos_confirmados = sum(
            float(p.monto) for p in participante.pagos 
            if p.estado == 'confirmado'
        )
        
        participante.pagado = total_pagos_confirmados >= float(participante.monto_debe)
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Pago rechazado exitosamente',
            'pago': pago.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/<int:pago_id>', methods=['GET'])
@jwt_required()
def obtener_pago(pago_id):
    """Obtiene información detallada de un pago"""
    try:
        usuario_id = int(get_jwt_identity())
        pago = Pago.query.get(pago_id)
        
        if not pago:
            return jsonify({'error': 'Pago no encontrado'}), 404
        
        # Verificar que el usuario tenga acceso (dueño del pago o creador del grupo)
        gasto = pago.gasto_participante.gasto
        participante = pago.gasto_participante
        
        if (participante.usuario_id != usuario_id and 
            gasto.grupo.creador_id != usuario_id):
            return jsonify({'error': 'No tienes acceso a este pago'}), 403
        
        pago_dict = pago.to_dict()
        
        # Agregar información adicional
        pago_dict['gasto_info'] = {
            'descripcion': gasto.descripcion,  # Corregir campo
            'grupo_nombre': gasto.grupo.nombre,
            'monto_debe': float(participante.monto_debe),
            'porcentaje': float(participante.porcentaje)
        }
        
        if participante.usuario_id != usuario_id:  # Si lo ve el creador del grupo
            pago_dict['usuario_info'] = participante.usuario.to_dict()
        
        return jsonify({'pago': pago_dict}), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/<int:pago_id>', methods=['DELETE'])
@jwt_required()
def eliminar_pago(pago_id):
    """Elimina un pago (solo si está pendiente y es del usuario)"""
    try:
        usuario_id = int(get_jwt_identity())
        pago = Pago.query.get(pago_id)
        
        if not pago:
            return jsonify({'error': 'Pago no encontrado'}), 404
        
        # Solo el dueño del pago puede eliminarlo
        participante = pago.gasto_participante
        if participante.usuario_id != usuario_id:
            return jsonify({'error': 'No puedes eliminar pagos de otros usuarios'}), 403
        
        # Solo se pueden eliminar pagos pendientes
        if pago.estado != 'pendiente':
            return jsonify({'error': 'Solo se pueden eliminar pagos pendientes'}), 400
        
        db.session.delete(pago)
        db.session.commit()
        
        return jsonify({'mensaje': 'Pago eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/pendientes', methods=['GET'])
@jwt_required()
def obtener_pagos_pendientes():
    """Obtiene pagos pendientes de confirmación para los grupos que administra el usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Obtener grupos donde el usuario es creador
        from app.modelos import Grupo
        grupos_admin = Grupo.query.filter_by(creador_id=usuario_id).all()
        
        pagos_pendientes = []
        
        for grupo in grupos_admin:
            gastos = Gasto.query.filter_by(grupo_id=grupo.id).all()
            
            for gasto in gastos:
                for participante in gasto.participantes:
                    for pago in participante.pagos:
                        if pago.estado == 'pendiente':
                            pago_dict = pago.to_dict()
                            pago_dict['gasto_info'] = {
                                'descripcion': gasto.descripcion,  # Corregir campo
                                'grupo_nombre': grupo.nombre,
                                'monto_debe': float(participante.monto_debe)
                            }
                            pago_dict['usuario_info'] = participante.usuario.to_dict()
                            pagos_pendientes.append(pago_dict)
        
        # Ordenar por fecha de pago
        pagos_pendientes.sort(key=lambda x: x['fecha_pago'], reverse=True)
        
        return jsonify({'pagos_pendientes': pagos_pendientes}), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@pagos_bp.route('/usuario', methods=['GET'])
@jwt_required()
def obtener_pagos_usuario():
    """Obtiene todos los pagos del usuario con filtros"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Obtener filtros de query params
        estado = request.args.get('estado')
        grupo_id = request.args.get('grupo_id', type=int)
        tipo = request.args.get('tipo', 'todos')  # 'enviados', 'recibidos', 'todos'
        
        pagos_resultado = []
        
        if tipo in ['enviados', 'todos']:
            # Pagos enviados por el usuario (participó en gastos y realizó pagos)
            pagos_enviados = db.session.query(Pago)\
                .join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
                .filter(GastoParticipante.usuario_id == usuario_id)\
                .all()
            
            for pago in pagos_enviados:
                participante = pago.gasto_participante
                gasto = participante.gasto
                try:
                    pago_data = {
                        'id': pago.id,
                        'monto': float(pago.monto),
                        'fecha_pago': pago.fecha_pago.isoformat() if pago.fecha_pago else None,
                        'fecha_confirmacion': pago.fecha_confirmacion.isoformat() if pago.fecha_confirmacion else None,
                        'numero_referencia': pago.numero_referencia,
                        'notas': pago.notas,
                        'estado': pago.estado,
                        'gasto_id': gasto.id,
                        'gasto_descripcion': gasto.descripcion,
                        'grupo_id': gasto.grupo_id,
                        'grupo_nombre': gasto.grupo.nombre if gasto.grupo else 'Grupo eliminado',
                        'usuario_id': participante.usuario_id,
                        'usuario_nombre': f"{participante.usuario.primer_nombre} {participante.usuario.primer_apellido}" if participante.usuario else 'Usuario eliminado',
                        'pagado_por_id': gasto.pagado_por_id,
                        'pagado_por_nombre': f"{gasto.pagado_por.primer_nombre} {gasto.pagado_por.primer_apellido}" if gasto.pagado_por else 'Usuario eliminado',
                        'tipo': 'enviado'
                    }
                    pagos_resultado.append(pago_data)
                except Exception as inner_e:
                    print(f"Error procesando pago enviado {pago.id}: {str(inner_e)}")
                    continue
        
        if tipo in ['recibidos', 'todos']:
            # Pagos recibidos por el usuario (pagos de gastos que él creó)
            pagos_recibidos = db.session.query(Pago)\
                .join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
                .join(Gasto, GastoParticipante.gasto_id == Gasto.id)\
                .filter(Gasto.pagado_por_id == usuario_id)\
                .all()
            
            for pago in pagos_recibidos:
                participante = pago.gasto_participante
                gasto = participante.gasto
                try:
                    pago_data = {
                        'id': pago.id,
                        'monto': float(pago.monto),
                        'fecha_pago': pago.fecha_pago.isoformat() if pago.fecha_pago else None,
                        'fecha_confirmacion': pago.fecha_confirmacion.isoformat() if pago.fecha_confirmacion else None,
                        'numero_referencia': pago.numero_referencia,
                        'notas': pago.notas,
                        'estado': pago.estado,
                        'gasto_id': gasto.id,
                        'gasto_descripcion': gasto.descripcion,
                        'grupo_id': gasto.grupo_id,
                        'grupo_nombre': gasto.grupo.nombre if gasto.grupo else 'Grupo eliminado',
                        'usuario_id': participante.usuario_id,
                        'usuario_nombre': f"{participante.usuario.primer_nombre} {participante.usuario.primer_apellido}" if participante.usuario else 'Usuario eliminado',
                        'pagado_por_id': gasto.pagado_por_id,
                        'pagado_por_nombre': f"{gasto.pagado_por.primer_nombre} {gasto.pagado_por.primer_apellido}" if gasto.pagado_por else 'Usuario eliminado',
                        'tipo': 'recibido'
                    }
                    pagos_resultado.append(pago_data)
                except Exception as inner_e:
                    print(f"Error procesando pago recibido {pago.id}: {str(inner_e)}")
                    continue
        
        # Aplicar filtros
        if estado:
            pagos_resultado = [p for p in pagos_resultado if p['estado'] == estado]
        
        if grupo_id:
            pagos_resultado = [p for p in pagos_resultado if p['grupo_id'] == grupo_id]
        
        # Ordenar por fecha
        pagos_resultado.sort(key=lambda x: x['fecha_pago'] or '1900-01-01', reverse=True)
        
        return jsonify({'pagos': pagos_resultado}), 200
        
    except Exception as e:
        print(f"Error al obtener pagos del usuario: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500