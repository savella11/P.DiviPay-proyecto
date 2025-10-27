from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func, desc
from app.modelos import db, Usuario, Grupo, Gasto, Pago, GastoParticipante
from datetime import datetime, timedelta

usuarios_bp = Blueprint('usuarios', __name__, url_prefix='/api/usuarios')

@usuarios_bp.route('/estadisticas', methods=['GET'])
@jwt_required()
def obtener_estadisticas():
    """Obtener estadísticas del usuario actual"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Obtener estadísticas básicas
        total_grupos = db.session.query(func.count(Grupo.id))\
            .join(Grupo.miembros)\
            .filter(Usuario.id == usuario_id).scalar() or 0
            
        total_gastos = db.session.query(func.count(Gasto.id))\
            .filter(Gasto.pagado_por_id == usuario_id).scalar() or 0
            
        total_pagos = db.session.query(func.count(Pago.id))\
            .join(GastoParticipante)\
            .filter(GastoParticipante.usuario_id == usuario_id).scalar() or 0
            
        # Montos totales
        monto_total_pagado = db.session.query(func.sum(Pago.monto))\
            .join(GastoParticipante)\
            .filter(GastoParticipante.usuario_id == usuario_id)\
            .filter(Pago.estado == 'confirmado').scalar() or 0
            
        monto_total_recibido = db.session.query(func.sum(Pago.monto))\
            .join(GastoParticipante)\
            .join(Gasto)\
            .filter(Gasto.pagado_por_id == usuario_id)\
            .filter(Pago.estado == 'confirmado').scalar() or 0
            
        # Gastos pendientes (donde el usuario debe dinero)
        gastos_pendientes = db.session.query(func.count(GastoParticipante.id))\
            .filter(GastoParticipante.usuario_id == usuario_id)\
            .filter(GastoParticipante.pagado == False).scalar() or 0
            
        # Actividad reciente (últimos 10 registros)
        fecha_limite = datetime.now() - timedelta(days=30)
        
        # Pagos recientes del usuario
        pagos_recientes = db.session.query(Pago, Gasto)\
            .join(GastoParticipante)\
            .join(Gasto)\
            .filter(GastoParticipante.usuario_id == usuario_id)\
            .filter(Pago.fecha_pago > fecha_limite)\
            .order_by(desc(Pago.fecha_pago))\
            .limit(5).all()
            
        # Gastos creados recientes
        gastos_recientes = db.session.query(Gasto)\
            .filter(Gasto.pagado_por_id == usuario_id)\
            .filter(Gasto.fecha_gasto > fecha_limite)\
            .order_by(desc(Gasto.fecha_gasto))\
            .limit(5).all()
            
        actividad_reciente = []
        
        # Agregar pagos a la actividad
        for pago, gasto in pagos_recientes:
            actividad_reciente.append({
                'tipo': 'Pago Realizado',
                'descripcion': f'Pagaste ${pago.monto} para "{gasto.descripcion}"',
                'fecha': pago.fecha_pago.isoformat(),
                'monto': float(pago.monto)
            })
            
        # Agregar gastos a la actividad
        for gasto in gastos_recientes:
            actividad_reciente.append({
                'tipo': 'Gasto Creado',
                'descripcion': f'Creaste el gasto "{gasto.descripcion}" por ${gasto.monto}',
                'fecha': gasto.fecha_gasto.isoformat(),
                'monto': float(gasto.monto)
            })
            
        # Ordenar actividad por fecha
        actividad_reciente.sort(key=lambda x: x['fecha'], reverse=True)
        actividad_reciente = actividad_reciente[:10]  # Limitar a 10
        
        estadisticas = {
            'total_grupos': total_grupos,
            'total_gastos': total_gastos,
            'total_pagos': total_pagos,
            'monto_total_pagado': float(monto_total_pagado),
            'monto_total_recibido': float(monto_total_recibido),
            'gastos_pendientes': gastos_pendientes,
            'actividad_reciente': actividad_reciente
        }
        
        return jsonify(estadisticas), 200
        
    except Exception as e:
        print(f"Error al obtener estadísticas: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@usuarios_bp.route('/actividad', methods=['GET'])
@jwt_required()
def obtener_actividad():
    """Obtener actividad detallada del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        limite = request.args.get('limite', 20, type=int)
        
        # Obtener actividad más detallada
        fecha_limite = datetime.now() - timedelta(days=90)
        
        actividad = []
        
        # Pagos del usuario
        pagos = db.session.query(Pago, GastoParticipante, Gasto, Grupo)\
            .join(GastoParticipante)\
            .join(Gasto)\
            .join(Grupo)\
            .filter(GastoParticipante.usuario_id == usuario_id)\
            .filter(Pago.fecha_pago > fecha_limite)\
            .order_by(desc(Pago.fecha_pago))\
            .limit(limite).all()
            
        for pago, participante, gasto, grupo in pagos:
            actividad.append({
                'tipo': 'pago',
                'descripcion': f'Pago de ${pago.monto} para "{gasto.descripcion}"',
                'fecha': pago.fecha_pago.isoformat(),
                'monto': float(pago.monto),
                'estado': pago.estado,
                'grupo': grupo.nombre,
                'gasto_id': gasto.id,
                'grupo_id': grupo.id
            })
            
        # Gastos creados por el usuario
        gastos = db.session.query(Gasto, Grupo)\
            .join(Grupo)\
            .filter(Gasto.pagado_por_id == usuario_id)\
            .filter(Gasto.fecha_gasto > fecha_limite)\
            .order_by(desc(Gasto.fecha_gasto))\
            .limit(limite).all()
            
        for gasto, grupo in gastos:
            actividad.append({
                'tipo': 'gasto_creado',
                'descripcion': f'Creaste el gasto "{gasto.descripcion}" por ${gasto.monto}',
                'fecha': gasto.fecha_gasto.isoformat(),
                'monto': float(gasto.monto),
                'grupo': grupo.nombre,
                'gasto_id': gasto.id,
                'grupo_id': grupo.id
            })
        
        # Ordenar por fecha
        actividad.sort(key=lambda x: x['fecha'], reverse=True)
        
        return jsonify({
            'actividad': actividad[:limite]
        }), 200
        
    except Exception as e:
        print(f"Error al obtener actividad: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500