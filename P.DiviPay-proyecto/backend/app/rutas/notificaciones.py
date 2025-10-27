from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.modelos import Usuario, Grupo, Gasto, GastoParticipante, Pago, Invitacion
from datetime import datetime, timedelta
from sqlalchemy import desc, or_

notificaciones_bp = Blueprint('notificaciones', __name__)

@notificaciones_bp.route('/', methods=['GET'])
@jwt_required()
def obtener_notificaciones():
    """Obtiene todas las notificaciones para el usuario actual"""
    try:
        usuario_id = int(get_jwt_identity())
        notificaciones = []
        
        # 1. Pagos pendientes de confirmación (si es administrador de grupos)
        grupos_admin = Grupo.query.filter_by(creador_id=usuario_id).all()
        for grupo in grupos_admin:
            gastos = Gasto.query.filter_by(grupo_id=grupo.id).all()
            for gasto in gastos:
                for participante in gasto.participantes:
                    pagos_pendientes = [p for p in participante.pagos if p.estado == 'pendiente']
                    for pago in pagos_pendientes:
                        notificaciones.append({
                            'id': f"pago_pendiente_{pago.id}",
                            'tipo': 'pago_pendiente',
                            'titulo': 'Pago pendiente de confirmación',
                            'mensaje': f"{participante.usuario.primer_nombre} {participante.usuario.primer_apellido} pagó ${pago.monto} para '{gasto.descripcion}' en {grupo.nombre}",
                            'fecha': pago.fecha_pago.isoformat(),
                            'acciones': [
                                {'tipo': 'confirmar', 'url': f'/api/pagos/{pago.id}/confirmar', 'texto': 'Confirmar'},
                                {'tipo': 'rechazar', 'url': f'/api/pagos/{pago.id}/rechazar', 'texto': 'Rechazar'}
                            ],
                            'datos': {
                                'pago_id': pago.id,
                                'grupo_id': grupo.id,
                                'gasto_id': gasto.id,
                                'usuario_pagador': f"{participante.usuario.primer_nombre} {participante.usuario.primer_apellido}"
                            }
                        })
        
        # 2. Invitaciones pendientes
        invitaciones_pendientes = Invitacion.query.filter_by(
            correo=Usuario.query.get(usuario_id).correo,
            usado=False
        ).filter(Invitacion.fecha_expiracion > datetime.utcnow()).all()
        
        for invitacion in invitaciones_pendientes:
            notificaciones.append({
                'id': f"invitacion_{invitacion.id}",
                'tipo': 'invitacion_pendiente',
                'titulo': 'Invitación a grupo',
                'mensaje': f"Has sido invitado al grupo '{invitacion.grupo.nombre}' por {invitacion.invitado_por.primer_nombre} {invitacion.invitado_por.primer_apellido}",
                'fecha': invitacion.fecha_creacion.isoformat(),
                'acciones': [
                    {'tipo': 'aceptar', 'url': f'/api/grupos/unirse/{invitacion.codigo}', 'texto': 'Unirse al grupo'}
                ],
                'datos': {
                    'invitacion_id': invitacion.id,
                    'grupo_id': invitacion.grupo_id,
                    'codigo': invitacion.codigo
                }
            })
        
        # 3. Gastos sin pagar (del usuario)
        gastos_sin_pagar = db.session.query(Gasto, GastoParticipante).join(GastoParticipante).filter(
            GastoParticipante.usuario_id == usuario_id,
            GastoParticipante.pagado == False
        ).order_by(Gasto.fecha_creacion.desc()).limit(5).all()
        
        for gasto, participante in gastos_sin_pagar:
            # Verificar si ya hay pagos pendientes para este gasto
            pagos_pendientes = [p for p in participante.pagos if p.estado == 'pendiente']
            if not pagos_pendientes:  # Solo mostrar si no hay pagos pendientes
                notificaciones.append({
                    'id': f"gasto_sin_pagar_{gasto.id}",
                    'tipo': 'gasto_sin_pagar',
                    'titulo': 'Gasto pendiente de pago',
                    'mensaje': f"Tienes ${participante.monto_asignado} pendiente por '{gasto.descripcion}' en {gasto.grupo.nombre}",
                    'fecha': gasto.fecha_creacion.isoformat(),
                    'acciones': [
                        {'tipo': 'pagar', 'url': f'/gastos/{gasto.id}/pagar', 'texto': 'Pagar ahora'}
                    ],
                    'datos': {
                        'gasto_id': gasto.id,
                        'participante_id': participante.id,
                        'monto_debe': float(participante.monto_asignado)
                    }
                })
        
        # 4. Pagos confirmados/rechazados recientes
        pagos_actualizados = db.session.query(Pago, GastoParticipante, Gasto).join(GastoParticipante).join(Gasto).filter(
            GastoParticipante.usuario_id == usuario_id,
            Pago.fecha_confirmacion.isnot(None),
            Pago.fecha_confirmacion > datetime.utcnow() - timedelta(days=7)
        ).order_by(Pago.fecha_confirmacion.desc()).limit(3).all()
        
        for pago, participante, gasto in pagos_actualizados:
            notificaciones.append({
                'id': f"pago_actualizado_{pago.id}",
                'tipo': f"pago_{pago.estado}",
                'titulo': f"Pago {pago.estado}",
                'mensaje': f"Tu pago de ${pago.monto} para '{gasto.descripcion}' ha sido {pago.estado}",
                'fecha': pago.fecha_confirmacion.isoformat(),
                'acciones': [],
                'datos': {
                    'pago_id': pago.id,
                    'gasto_id': gasto.id,
                    'estado': pago.estado
                }
            })
        
        # 5. Recordatorios de gastos próximos a vencer (si hay alguna lógica de vencimiento)
        # Por simplicidad, mostraremos gastos creados hace más de 7 días sin pagar
        gastos_antiguos = db.session.query(Gasto, GastoParticipante).join(GastoParticipante).filter(
            GastoParticipante.usuario_id == usuario_id,
            GastoParticipante.pagado == False,
            Gasto.fecha_creacion < datetime.utcnow() - timedelta(days=7)
        ).order_by(Gasto.fecha_creacion.asc()).limit(3).all()
        
        for gasto, participante in gastos_antiguos:
            # Solo si no hay pagos pendientes
            pagos_pendientes = [p for p in participante.pagos if p.estado == 'pendiente']
            if not pagos_pendientes:
                notificaciones.append({
                    'id': f"recordatorio_{gasto.id}",
                    'tipo': 'recordatorio',
                    'titulo': 'Recordatorio de pago',
                    'mensaje': f"Recordatorio: Tienes ${participante.monto_asignado} pendiente desde hace más de 7 días en '{gasto.descripcion}'",
                    'fecha': gasto.fecha_creacion.isoformat(),
                    'acciones': [
                        {'tipo': 'pagar', 'url': f'/gastos/{gasto.id}/pagar', 'texto': 'Pagar ahora'}
                    ],
                    'datos': {
                        'gasto_id': gasto.id,
                        'participante_id': participante.id,
                        'dias_pendiente': (datetime.utcnow() - gasto.fecha_creacion).days
                    }
                })
        
        # Ordenar notificaciones por fecha (más recientes primero)
        notificaciones.sort(key=lambda x: x['fecha'], reverse=True)
        
        return jsonify({
            'notificaciones': notificaciones,
            'total': len(notificaciones)
        }), 200
        
    except Exception as e:
        print(f"Error al obtener notificaciones: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@notificaciones_bp.route('/resumen', methods=['GET'])
@jwt_required()
def obtener_resumen_notificaciones():
    """Obtiene un resumen de notificaciones pendientes"""
    try:
        usuario_id = int(get_jwt_identity())
        resumen = {
            'pagos_pendientes_confirmacion': 0,
            'invitaciones_pendientes': 0,
            'gastos_sin_pagar': 0,
            'recordatorios': 0
        }
        
        # Contar pagos pendientes de confirmación
        grupos_admin = Grupo.query.filter_by(creador_id=usuario_id).all()
        for grupo in grupos_admin:
            gastos = Gasto.query.filter_by(grupo_id=grupo.id).all()
            for gasto in gastos:
                for participante in gasto.participantes:
                    pagos_pendientes = len([p for p in participante.pagos if p.estado == 'pendiente'])
                    resumen['pagos_pendientes_confirmacion'] += pagos_pendientes
        
        # Contar invitaciones pendientes
        resumen['invitaciones_pendientes'] = Invitacion.query.filter_by(
            correo=Usuario.query.get(usuario_id).correo,
            usado=False
        ).filter(Invitacion.fecha_expiracion > datetime.utcnow()).count()
        
        # Contar gastos sin pagar
        resumen['gastos_sin_pagar'] = db.session.query(GastoParticipante).filter(
            GastoParticipante.usuario_id == usuario_id,
            GastoParticipante.pagado == False
        ).count()
        
        # Contar recordatorios (gastos antiguos sin pagar)
        resumen['recordatorios'] = db.session.query(Gasto).join(GastoParticipante).filter(
            GastoParticipante.usuario_id == usuario_id,
            GastoParticipante.pagado == False,
            Gasto.fecha_creacion < datetime.utcnow() - timedelta(days=7)
        ).count()
        
        resumen['total'] = sum(resumen.values())
        
        return jsonify({'resumen': resumen}), 200
        
    except Exception as e:
        print(f"Error al obtener resumen de notificaciones: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@notificaciones_bp.route('/marcar-leida/<notificacion_id>', methods=['POST'])
@jwt_required()
def marcar_notificacion_leida(notificacion_id):
    """Marca una notificación como leída (placeholder para futuras implementaciones)"""
    try:
        # En una implementación completa, esto actualizaría una tabla de notificaciones_usuario
        # Por ahora, solo retornamos éxito
        return jsonify({'mensaje': 'Notificación marcada como leída'}), 200
        
    except Exception as e:
        print(f"Error al marcar notificación como leída: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@notificaciones_bp.route('/configuracion', methods=['GET'])
@jwt_required()
def obtener_configuracion_notificaciones():
    """Obtiene la configuración de notificaciones del usuario"""
    try:
        # En una implementación completa, esto vendría de la base de datos
        # Por ahora, retornamos configuración por defecto
        configuracion = {
            'email_notificaciones': True,
            'notificar_pagos_pendientes': True,
            'notificar_invitaciones': True,
            'notificar_recordatorios': True,
            'frecuencia_recordatorios': 'diaria'  # diaria, semanal, nunca
        }
        
        return jsonify({'configuracion': configuracion}), 200
        
    except Exception as e:
        print(f"Error al obtener configuración de notificaciones: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@notificaciones_bp.route('/configuracion', methods=['PUT'])
@jwt_required()
def actualizar_configuracion_notificaciones():
    """Actualiza la configuración de notificaciones del usuario"""
    try:
        datos = request.get_json()
        
        # En una implementación completa, esto se guardaría en la base de datos
        # Por ahora, solo validamos y retornamos éxito
        
        configuracion_valida = {
            'email_notificaciones': datos.get('email_notificaciones', True),
            'notificar_pagos_pendientes': datos.get('notificar_pagos_pendientes', True),
            'notificar_invitaciones': datos.get('notificar_invitaciones', True),
            'notificar_recordatorios': datos.get('notificar_recordatorios', True),
            'frecuencia_recordatorios': datos.get('frecuencia_recordatorios', 'diaria')
        }
        
        return jsonify({
            'mensaje': 'Configuración actualizada exitosamente',
            'configuracion': configuracion_valida
        }), 200
        
    except Exception as e:
        print(f"Error al actualizar configuración de notificaciones: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500