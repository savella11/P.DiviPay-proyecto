from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.modelos import Usuario, Grupo, Gasto, GastoParticipante, Pago
from datetime import datetime

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/estadisticas', methods=['GET'])
@jwt_required()
def obtener_estadisticas_generales():
    """Obtiene información básica del usuario - estadísticas removidas"""
    try:
        usuario_id = int(get_jwt_identity())
        usuario = Usuario.query.get(usuario_id)
        
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        # Respuesta simplificada sin estadísticas
        return jsonify({
            'mensaje': 'Dashboard simplificado - estadísticas removidas',
            'usuario': {
                'id': usuario.id,
                'nombre': f"{usuario.primer_nombre} {usuario.primer_apellido}",
                'correo': usuario.correo
            }
        }), 200
        
    except Exception as e:
        print(f"Error en dashboard: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@dashboard_bp.route('/actividad-reciente', methods=['GET'])
@jwt_required()
def obtener_actividad_reciente():
    """Obtiene la actividad reciente del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        limite = request.args.get('limite', 10, type=int)
        
        actividades = []
        
        # Gastos recientes donde participa
        participaciones = GastoParticipante.query.filter_by(usuario_id=usuario_id).limit(limite).all()
        
        for participacion in participaciones:
            gasto = participacion.gasto
            if gasto and gasto.grupo:
                actividades.append({
                    'tipo': 'gasto_agregado',
                    'fecha': gasto.fecha_creacion.isoformat() if gasto.fecha_creacion else datetime.utcnow().isoformat(),
                    'descripcion': f"Participas en '{gasto.descripcion}' del grupo '{gasto.grupo.nombre}'",
                    'monto': float(participacion.monto_asignado),
                    'gasto_id': gasto.id,
                    'grupo_id': gasto.grupo_id
                })
        
        # Ordenar por fecha más reciente
        actividades.sort(key=lambda x: x['fecha'], reverse=True)
        
        return jsonify({
            'actividades': actividades[:limite]
        }), 200
        
    except Exception as e:
        print(f"Error al obtener actividad reciente: {str(e)}")
        return jsonify({
            'actividades': []
        }), 200


@dashboard_bp.route('/balance-general', methods=['GET'])
@jwt_required()
def obtener_balance_general():
    """Obtiene el balance general del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Balance simplificado
        participaciones = GastoParticipante.query.filter_by(usuario_id=usuario_id).all()
        
        debe = sum(float(p.monto_asignado) for p in participaciones if not p.pagado)
        le_deben = 0  # Simplificado por ahora
        balance_neto = le_deben - debe
        
        return jsonify({
            'balance': {
                'debe': debe,
                'le_deben': le_deben,
                'balance_neto': balance_neto,
                'grupos': []  # Simplificado por ahora
            }
        }), 200
        
    except Exception as e:
        print(f"Error al obtener balance: {str(e)}")
        return jsonify({
            'balance': {
                'debe': 0,
                'le_deben': 0,
                'balance_neto': 0,
                'grupos': []
            }
        }), 200


@dashboard_bp.route('/debug-usuario', methods=['GET'])
@jwt_required()
def debug_usuario():
    """Debug: Información detallada del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        usuario = Usuario.query.get(usuario_id)
        
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        # Información básica del usuario
        info_usuario = {
            'id': usuario.id,
            'correo': usuario.correo,
            'nombre': f"{usuario.primer_nombre} {usuario.primer_apellido}",
            'verificado': usuario.verificado,
            'activo': usuario.activo
        }
        
        # Grupos donde participa
        grupos_info = []
        for grupo in usuario.grupos:
            grupos_info.append({
                'id': grupo.id,
                'nombre': grupo.nombre,
                'creador_id': grupo.creador_id,
                'es_creador': grupo.creador_id == usuario_id,
                'total_miembros': len(grupo.miembros),
                'total_gastos': len(grupo.gastos)
            })
        
        # Participaciones en gastos
        participaciones = GastoParticipante.query.filter_by(usuario_id=usuario_id).all()
        participaciones_info = []
        for p in participaciones:
            participaciones_info.append({
                'id': p.id,
                'gasto_id': p.gasto_id,
                'gasto_descripcion': p.gasto.descripcion if p.gasto else 'N/A',
                'monto_asignado': float(p.monto_asignado),
                'pagado': p.pagado,
                'grupo_nombre': p.gasto.grupo.nombre if p.gasto and p.gasto.grupo else 'N/A'
            })
        
        # Gastos creados por el usuario
        gastos_creados = Gasto.query.filter_by(pagado_por_id=usuario_id).all()
        gastos_creados_info = []
        for g in gastos_creados:
            gastos_creados_info.append({
                'id': g.id,
                'descripcion': g.descripcion,
                'monto': float(g.monto),
                'grupo_nombre': g.grupo.nombre if g.grupo else 'N/A',
                'total_participantes': len(g.participantes)
            })
        
        # Pagos realizados
        pagos_realizados = []
        for participacion in participaciones:
            pagos = Pago.query.filter_by(gasto_participante_id=participacion.id).all()
            for pago in pagos:
                pagos_realizados.append({
                    'id': pago.id,
                    'monto': float(pago.monto),
                    'estado': pago.estado,
                    'fecha_pago': pago.fecha_pago.isoformat() if pago.fecha_pago else None,
                    'gasto_descripcion': participacion.gasto.descripcion if participacion.gasto else 'N/A'
                })
        
        return jsonify({
            'usuario': info_usuario,
            'grupos': grupos_info,
            'participaciones': participaciones_info,
            'gastos_creados': gastos_creados_info,
            'pagos_realizados': pagos_realizados,
            'resumen': {
                'total_grupos': len(grupos_info),
                'total_participaciones': len(participaciones_info),
                'total_gastos_creados': len(gastos_creados_info),
                'total_pagos_realizados': len(pagos_realizados)
            }
        }), 200
        
    except Exception as e:
        print(f"Error en debug_usuario: {str(e)}")
        return jsonify({'error': f'Error interno: {str(e)}'}), 500