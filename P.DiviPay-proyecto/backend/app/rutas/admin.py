from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.modelos import Usuario, Grupo, Gasto, GastoParticipante, Invitacion, Pago
from datetime import datetime, timedelta
from sqlalchemy import func, and_, or_

admin_bp = Blueprint('admin', __name__)

def verificar_admin():
    """Función auxiliar para verificar si el usuario es admin"""
    usuario_id = get_jwt_identity()
    usuario = Usuario.query.get(usuario_id)
    
    if not usuario or usuario.rol != 'admin':
        return False, usuario
    
    return True, usuario

@admin_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def obtener_dashboard():
    """Obtiene estadísticas generales para el dashboard de admin"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        # Estadísticas de usuarios
        total_usuarios = Usuario.query.count()
        usuarios_verificados = Usuario.query.filter_by(verificado=True).count()
        usuarios_activos = Usuario.query.filter_by(activo=True).count()
        
        # Estadísticas de grupos
        total_grupos = Grupo.query.count()
        grupos_activos = Grupo.query.filter_by(activo=True).count()
        
        # Estadísticas de gastos
        total_gastos = Gasto.query.count()
        monto_total_gastos = db.session.query(func.sum(Gasto.monto)).scalar() or 0
        
        # Estadísticas de pagos
        total_pagos = Pago.query.count()
        pagos_pendientes = Pago.query.filter_by(estado='pendiente').count()
        pagos_confirmados = Pago.query.filter_by(estado='confirmado').count()
        monto_total_pagos = db.session.query(func.sum(Pago.monto)).filter_by(estado='confirmado').scalar() or 0
        
        # Invitaciones
        total_invitaciones = Invitacion.query.count()
        invitaciones_pendientes = Invitacion.query.filter_by(usado=False).count()
        
        # Actividad reciente (últimos 30 días)
        hace_30_dias = datetime.utcnow() - timedelta(days=30)
        
        usuarios_nuevos_mes = Usuario.query.filter(Usuario.fecha_creacion >= hace_30_dias).count()
        gastos_nuevos_mes = Gasto.query.filter(Gasto.fecha_creacion >= hace_30_dias).count()
        
        return jsonify({
            'usuarios': {
                'total': total_usuarios,
                'verificados': usuarios_verificados,
                'activos': usuarios_activos,
                'nuevos_este_mes': usuarios_nuevos_mes
            },
            'grupos': {
                'total': total_grupos,
                'activos': grupos_activos
            },
            'gastos': {
                'total': total_gastos,
                'monto_total': float(monto_total_gastos),
                'nuevos_este_mes': gastos_nuevos_mes
            },
            'pagos': {
                'total': total_pagos,
                'pendientes': pagos_pendientes,
                'confirmados': pagos_confirmados,
                'monto_total_confirmado': float(monto_total_pagos)
            },
            'invitaciones': {
                'total': total_invitaciones,
                'pendientes': invitaciones_pendientes
            }
        }), 200
        
    except Exception as e:
        print(f"Error en admin dashboard: {str(e)}")
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/usuarios', methods=['GET'])
@jwt_required()
def obtener_usuarios():
    """Obtiene lista de todos los usuarios"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        # Parámetros de paginación
        pagina = request.args.get('pagina', 1, type=int)
        por_pagina = request.args.get('por_pagina', 20, type=int)
        busqueda = request.args.get('busqueda', '', type=str)
        
        # Consulta base
        query = Usuario.query
        
        # Filtro de búsqueda
        if busqueda:
            query = query.filter(
                or_(
                    Usuario.primer_nombre.ilike(f'%{busqueda}%'),
                    Usuario.primer_apellido.ilike(f'%{busqueda}%'),
                    Usuario.correo.ilike(f'%{busqueda}%'),
                    Usuario.numero_documento.ilike(f'%{busqueda}%')
                )
            )
        
        # Paginación
        usuarios_paginados = query.order_by(Usuario.fecha_creacion.desc()).paginate(
            page=pagina, 
            per_page=por_pagina, 
            error_out=False
        )
        
        return jsonify({
            'usuarios': [usuario.to_dict() for usuario in usuarios_paginados.items],
            'total': usuarios_paginados.total,
            'paginas': usuarios_paginados.pages,
            'pagina_actual': pagina,
            'por_pagina': por_pagina
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/usuarios/<int:usuario_id>', methods=['PUT'])
@jwt_required()
def actualizar_usuario(usuario_id):
    """Actualiza información de un usuario"""
    try:
        es_admin, admin_usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        usuario = Usuario.query.get(usuario_id)
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        datos = request.get_json()
        
        # Campos que se pueden actualizar
        if 'activo' in datos:
            usuario.activo = datos['activo']
        
        if 'verificado' in datos:
            usuario.verificado = datos['verificado']
        
        if 'rol' in datos and datos['rol'] in ['admin', 'usuario']:
            usuario.rol = datos['rol']
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Usuario actualizado exitosamente',
            'usuario': usuario.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/grupos', methods=['GET'])
@jwt_required()
def obtener_grupos_admin():
    """Obtiene lista de todos los grupos"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        # Parámetros de paginación y filtros
        pagina = request.args.get('pagina', 1, type=int)
        por_pagina = request.args.get('por_pagina', 20, type=int)
        busqueda = request.args.get('busqueda', '', type=str)
        activo = request.args.get('activo', '', type=str)
        creador = request.args.get('creador', '', type=str)
        
        # Consulta base
        query = Grupo.query
        
        # Filtro de búsqueda
        if busqueda:
            query = query.filter(
                or_(
                    Grupo.nombre.ilike(f'%{busqueda}%'),
                    Grupo.descripcion.ilike(f'%{busqueda}%')
                )
            )
        
        # Filtro por estado activo
        if activo == 'true':
            query = query.filter(Grupo.activo == True)
        elif activo == 'false':
            query = query.filter(Grupo.activo == False)
        
        # Filtro por creador
        if creador:
            # Buscar usuarios que coincidan con el filtro
            usuarios_coincidentes = Usuario.query.filter(
                or_(
                    Usuario.primer_nombre.ilike(f'%{creador}%'),
                    Usuario.primer_apellido.ilike(f'%{creador}%'),
                    Usuario.correo.ilike(f'%{creador}%')
                )
            ).all()
            
            if usuarios_coincidentes:
                ids_usuarios = [u.id for u in usuarios_coincidentes]
                query = query.filter(Grupo.creador_id.in_(ids_usuarios))
        
        # Paginación
        grupos_paginados = query.order_by(Grupo.fecha_creacion.desc()).paginate(
            page=pagina, 
            per_page=por_pagina, 
            error_out=False
        )
        
        grupos_info = []
        for grupo in grupos_paginados.items:
            try:
                grupo_dict = grupo.to_dict()
                
                # Obtener información del creador de forma segura
                creador = Usuario.query.get(grupo.creador_id)
                grupo_dict['creador_info'] = {
                    'id': creador.id,
                    'primer_nombre': creador.primer_nombre,
                    'primer_apellido': creador.primer_apellido,
                    'correo': creador.correo
                } if creador else {
                    'id': None,
                    'primer_nombre': 'Usuario eliminado',
                    'primer_apellido': '',
                    'correo': ''
                }
                
                # Calcular estadísticas de forma segura
                try:
                    grupo_dict['total_gastos'] = len(grupo.gastos) if grupo.gastos else 0
                    grupo_dict['monto_total_gastos'] = sum(float(gasto.monto) for gasto in grupo.gastos) if grupo.gastos else 0
                except Exception:
                    grupo_dict['total_gastos'] = 0
                    grupo_dict['monto_total_gastos'] = 0
                
                grupos_info.append(grupo_dict)
            except Exception as e:
                # Si hay error con un grupo específico, lo omitimos pero continuamos
                print(f"Error procesando grupo {grupo.id}: {str(e)}")
                continue
        
        return jsonify({
            'grupos': grupos_info,
            'total': grupos_paginados.total,
            'paginas': grupos_paginados.pages,
            'pagina_actual': pagina,
            'por_pagina': por_pagina
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/grupos/<int:grupo_id>', methods=['PUT'])
@jwt_required()
def actualizar_grupo_admin(grupo_id):
    """Actualiza información de un grupo"""
    try:
        es_admin, admin_usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        grupo = Grupo.query.get(grupo_id)
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        datos = request.get_json()
        
        if 'activo' in datos:
            grupo.activo = datos['activo']
        
        if 'nombre' in datos:
            grupo.nombre = datos['nombre']
        
        if 'descripcion' in datos:
            grupo.descripcion = datos['descripcion']
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Grupo actualizado exitosamente',
            'grupo': grupo.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/gastos', methods=['GET'])
@jwt_required()
def obtener_gastos_admin():
    """Obtiene lista de todos los gastos"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        # Parámetros de paginación y filtros
        pagina = request.args.get('pagina', 1, type=int)
        por_pagina = request.args.get('por_pagina', 20, type=int)
        busqueda = request.args.get('busqueda', '', type=str)
        grupo = request.args.get('grupo', '', type=str)
        categoria = request.args.get('categoria', '', type=str)
        fecha_inicio = request.args.get('fecha_inicio', '', type=str)
        fecha_fin = request.args.get('fecha_fin', '', type=str)
        
        # Consulta base
        query = Gasto.query
        
        # Filtro de búsqueda general
        if busqueda:
            query = query.filter(
                or_(
                    Gasto.descripcion.ilike(f'%{busqueda}%'),
                    Gasto.categoria.ilike(f'%{busqueda}%')
                )
            )
        
        # Filtro por grupo
        if grupo:
            query = query.join(Grupo).filter(Grupo.nombre.ilike(f'%{grupo}%'))
        
        # Filtro por categoría
        if categoria:
            query = query.filter(Gasto.categoria.ilike(f'%{categoria}%'))
        
        # Filtro por fecha de inicio
        if fecha_inicio:
            try:
                fecha_inicio_dt = datetime.strptime(fecha_inicio, '%Y-%m-%d').date()
                query = query.filter(Gasto.fecha_gasto >= fecha_inicio_dt)
            except ValueError:
                pass
        
        # Filtro por fecha de fin
        if fecha_fin:
            try:
                fecha_fin_dt = datetime.strptime(fecha_fin, '%Y-%m-%d').date()
                query = query.filter(Gasto.fecha_gasto <= fecha_fin_dt)
            except ValueError:
                pass
        
        # Paginación
        gastos_paginados = query.order_by(Gasto.fecha_creacion.desc()).paginate(
            page=pagina, 
            per_page=por_pagina, 
            error_out=False
        )
        
        gastos_info = []
        for gasto in gastos_paginados.items:
            gasto_dict = gasto.to_dict()
            
            # Obtener información del usuario que pagó
            usuario_pagador = Usuario.query.get(gasto.pagado_por_id)
            gasto_dict['usuario_info'] = {
                'id': usuario_pagador.id,
                'primer_nombre': usuario_pagador.primer_nombre,
                'primer_apellido': usuario_pagador.primer_apellido,
                'correo': usuario_pagador.correo
            } if usuario_pagador else None
            
            # Obtener información del grupo
            grupo = Grupo.query.get(gasto.grupo_id)
            gasto_dict['grupo_info'] = {
                'id': grupo.id,
                'nombre': grupo.nombre
            } if grupo else None
            
            # Calcular estadísticas de participantes y pagos
            gasto_dict['total_participantes'] = len(gasto.participantes)
            
            # Contar pagos confirmados
            pagos_confirmados = 0
            for participante in gasto.participantes:
                for pago in participante.pagos:
                    if pago.estado == 'confirmado':
                        pagos_confirmados += 1
                        break  # Solo contar un pago confirmado por participante
            
            gasto_dict['pagos_confirmados'] = pagos_confirmados
            gastos_info.append(gasto_dict)
        
        return jsonify({
            'gastos': gastos_info,
            'total': gastos_paginados.total,
            'paginas': gastos_paginados.pages,
            'pagina_actual': pagina,
            'por_pagina': por_pagina
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

# Endpoints DELETE faltantes

@admin_bp.route('/usuarios/<int:usuario_id>', methods=['DELETE'])
@jwt_required()
def eliminar_usuario(usuario_id):
    """Elimina un usuario (soft delete)"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        usuario_eliminar = Usuario.query.get(usuario_id)
        if not usuario_eliminar:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        # No permitir eliminar al último admin
        if usuario_eliminar.rol == 'admin':
            admins_count = Usuario.query.filter_by(rol='admin', activo=True).count()
            if admins_count <= 1:
                return jsonify({'error': 'No se puede eliminar el último administrador'}), 400
        
        # Soft delete
        usuario_eliminar.activo = False
        db.session.commit()
        
        return jsonify({'mensaje': 'Usuario eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/grupos/<int:grupo_id>', methods=['DELETE'])
@jwt_required()
def eliminar_grupo(grupo_id):
    """Elimina un grupo (soft delete)"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        grupo = Grupo.query.get(grupo_id)
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar si tiene gastos pendientes
        gastos_pendientes = Gasto.query.filter_by(grupo_id=grupo_id).count()
        if gastos_pendientes > 0:
            return jsonify({'error': 'No se puede eliminar un grupo con gastos asociados'}), 400
        
        # Soft delete
        grupo.activo = False
        db.session.commit()
        
        return jsonify({'mensaje': 'Grupo eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/gastos/<int:gasto_id>', methods=['DELETE'])
@jwt_required()
def eliminar_gasto(gasto_id):
    """Elimina un gasto"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        gasto = Gasto.query.get(gasto_id)
        if not gasto:
            return jsonify({'error': 'Gasto no encontrado'}), 404
        
        # Verificar si tiene pagos asociados
        pagos_asociados = Pago.query.join(GastoParticipante).filter(
            GastoParticipante.gasto_id == gasto_id,
            Pago.estado == 'confirmado'
        ).count()
        
        if pagos_asociados > 0:
            return jsonify({'error': 'No se puede eliminar un gasto con pagos confirmados'}), 400
        
        # Eliminar participantes y pagos pendientes primero
        db.session.query(Pago).join(GastoParticipante).filter(
            GastoParticipante.gasto_id == gasto_id
        ).delete(synchronize_session=False)
        
        db.session.query(GastoParticipante).filter_by(gasto_id=gasto_id).delete()
        
        # Eliminar el gasto
        db.session.delete(gasto)
        db.session.commit()
        
        return jsonify({'mensaje': 'Gasto eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/invitaciones/<int:invitacion_id>', methods=['DELETE'])
@jwt_required()
def eliminar_invitacion(invitacion_id):
    """Cancela/elimina una invitación"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        invitacion = Invitacion.query.get(invitacion_id)
        if not invitacion:
            return jsonify({'error': 'Invitación no encontrada'}), 404
        
        if invitacion.usado:
            return jsonify({'error': 'No se puede eliminar una invitación ya utilizada'}), 400
        
        db.session.delete(invitacion)
        db.session.commit()
        
        return jsonify({'mensaje': 'Invitación eliminada exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/pagos', methods=['GET'])
@jwt_required()
def obtener_pagos_admin():
    """Obtiene todos los pagos para administración"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        pagina = request.args.get('pagina', 1, type=int)
        por_pagina = request.args.get('por_pagina', 20, type=int)
        estado = request.args.get('estado', '')
        gasto = request.args.get('gasto', '')
        usuario_filtro = request.args.get('usuario', '')
        
        query = Pago.query
        
        # Aplicar filtros
        if estado:
            query = query.filter(Pago.estado == estado)
        
        if gasto:
            # Filtrar por descripción del gasto a través de GastoParticipante
            query = query.join(GastoParticipante).join(Gasto).filter(
                Gasto.descripcion.ilike(f'%{gasto}%')
            )
        
        if usuario_filtro:
            # Filtrar por usuario a través de GastoParticipante
            query = query.join(GastoParticipante).join(Usuario, GastoParticipante.usuario_id == Usuario.id).filter(
                or_(
                    Usuario.primer_nombre.ilike(f'%{usuario_filtro}%'),
                    Usuario.primer_apellido.ilike(f'%{usuario_filtro}%'),
                    Usuario.correo.ilike(f'%{usuario_filtro}%')
                )
            )
        
        # Paginación
        pagos_paginados = query.order_by(Pago.fecha_pago.desc()).paginate(
            page=pagina,
            per_page=por_pagina,
            error_out=False
        )
        
        pagos = []
        for pago in pagos_paginados.items:
            try:
                # Obtener el GastoParticipante relacionado
                participante = GastoParticipante.query.get(pago.participante_id)
                if not participante:
                    continue
                
                # Obtener información del gasto
                gasto_info = Gasto.query.get(participante.gasto_id)
                
                # Obtener información del usuario
                usuario_info = Usuario.query.get(participante.usuario_id)
                
                # Obtener información del grupo
                grupo_info = Grupo.query.get(gasto_info.grupo_id) if gasto_info else None
                
                pagos.append({
                    'id': pago.id,
                    'participante_id': pago.participante_id,
                    'gasto_id': participante.gasto_id if participante else None,
                    'usuario_id': participante.usuario_id if participante else None,
                    'monto': float(pago.monto),
                    'estado': pago.estado,
                    'fecha_pago': pago.fecha_pago.isoformat(),
                    'fecha_confirmacion': pago.fecha_confirmacion.isoformat() if pago.fecha_confirmacion else None,
                    'numero_referencia': pago.numero_referencia,
                    'notas': pago.notas,
                    'gasto_info': {
                        'descripcion': gasto_info.descripcion,
                        'grupo_nombre': grupo_info.nombre if grupo_info else None
                    } if gasto_info else None,
                    'usuario_info': {
                        'primer_nombre': usuario_info.primer_nombre,
                        'primer_apellido': usuario_info.primer_apellido,
                        'correo': usuario_info.correo
                    } if usuario_info else None
                })
            except Exception as e:
                # Si hay error con un pago específico, lo omitimos pero continuamos
                print(f"Error procesando pago {pago.id}: {str(e)}")
                continue
        
        return jsonify({
            'pagos': pagos,
            'total': pagos_paginados.total,
            'paginas': pagos_paginados.pages,
            'pagina_actual': pagina
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/pagos/<int:pago_id>/estado', methods=['PUT'])
@jwt_required()
def actualizar_estado_pago(pago_id):
    """Actualiza el estado de un pago"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        data = request.get_json()
        nuevo_estado = data.get('estado')
        notas = data.get('notas', '')
        
        if not nuevo_estado or nuevo_estado not in ['pendiente', 'confirmado', 'rechazado']:
            return jsonify({'error': 'Estado inválido'}), 400
        
        pago = Pago.query.get(pago_id)
        if not pago:
            return jsonify({'error': 'Pago no encontrado'}), 404
        
        pago.estado = nuevo_estado
        pago.notas = notas
        
        if nuevo_estado == 'confirmado':
            pago.fecha_confirmacion = datetime.utcnow()
        elif nuevo_estado == 'pendiente':
            pago.fecha_confirmacion = None
        
        db.session.commit()
        
        return jsonify({'mensaje': 'Estado del pago actualizado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/invitaciones', methods=['GET'])
@jwt_required()
def obtener_invitaciones_admin():
    """Obtiene todas las invitaciones para administración"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        pagina = request.args.get('pagina', 1, type=int)
        por_pagina = request.args.get('por_pagina', 20, type=int)
        usado = request.args.get('usado', '')
        grupo = request.args.get('grupo', '')
        correo = request.args.get('correo', '')
        
        query = Invitacion.query
        
        # Aplicar filtros
        if usado == 'true':
            query = query.filter(Invitacion.usado == True)
        elif usado == 'false':
            query = query.filter(Invitacion.usado == False)
        
        if grupo:
            query = query.join(Grupo).filter(Grupo.nombre.ilike(f'%{grupo}%'))
        
        if correo:
            query = query.filter(Invitacion.correo.ilike(f'%{correo}%'))
        
        # Paginación
        invitaciones_paginadas = query.order_by(Invitacion.fecha_creacion.desc()).paginate(
            page=pagina,
            per_page=por_pagina,
            error_out=False
        )
        
        invitaciones = []
        for invitacion in invitaciones_paginadas.items:
            try:
                invitacion_dict = invitacion.to_dict()
                
                # Obtener información del grupo
                grupo_info = Grupo.query.get(invitacion.grupo_id)
                invitacion_dict['grupo_info'] = {
                    'nombre': grupo_info.nombre
                } if grupo_info else None
                
                # Obtener información del usuario que envió la invitación
                enviada_por_info = Usuario.query.get(invitacion.invitado_por_id)
                invitacion_dict['enviada_por_info'] = {
                    'primer_nombre': enviada_por_info.primer_nombre,
                    'primer_apellido': enviada_por_info.primer_apellido,
                    'correo': enviada_por_info.correo
                } if enviada_por_info else None
                
                # Agregar estado de validez
                invitacion_dict['es_valida'] = invitacion.es_valida()
                
                # Para compatibilidad con el frontend
                invitacion_dict['enviada_por'] = invitacion.invitado_por_id
                
                invitaciones.append(invitacion_dict)
                
            except Exception as e:
                # Si hay error con una invitación específica, la omitimos pero continuamos
                print(f"Error procesando invitación {invitacion.id}: {str(e)}")
                continue
        
        return jsonify({
            'invitaciones': invitaciones,
            'total': invitaciones_paginadas.total,
            'paginas': invitaciones_paginadas.pages,
            'pagina_actual': pagina
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@admin_bp.route('/gastos/<int:gasto_id>', methods=['PUT'])
@jwt_required()
def actualizar_gasto(gasto_id):
    """Actualiza un gasto"""
    try:
        es_admin, usuario = verificar_admin()
        if not es_admin:
            return jsonify({'error': 'Acceso denegado. Se requieren privilegios de administrador'}), 403
        
        gasto = Gasto.query.get(gasto_id)
        if not gasto:
            return jsonify({'error': 'Gasto no encontrado'}), 404
        
        datos = request.get_json()
        
        # Actualizar campos permitidos
        if 'descripcion' in datos:
            gasto.descripcion = datos['descripcion']
        if 'monto' in datos:
            gasto.monto = datos['monto']
        if 'categoria' in datos:
            gasto.categoria = datos['categoria']
        if 'fecha_gasto' in datos:
            gasto.fecha_gasto = datetime.strptime(datos['fecha_gasto'], '%Y-%m-%d').date()
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Gasto actualizado exitosamente',
            'gasto': gasto.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500