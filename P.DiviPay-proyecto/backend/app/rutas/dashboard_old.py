from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.modelos import Usuario, Grupo, Gasto, GastoParticipante, Pago
from sqlalchemy import func, desc, text
from datetime import datetime, timedelta
from decimal import Decimal

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/estadisticas', methods=['GET'])
@jwt_required()
def obtener_estadisticas_generales():
    """Obtiene estadísticas generales del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        usuario = Usuario.query.get(usuario_id)
        
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        # Estadísticas básicas
        total_grupos = len(usuario.grupos)
        
        # Participaciones del usuario
        participaciones = GastoParticipante.query.filter_by(usuario_id=usuario_id).all()
        total_gastos = len(participaciones)
        
        # Calcular montos
        total_debe = sum(float(p.monto_asignado) for p in participaciones if not p.pagado)
        total_participado = sum(float(p.monto_asignado) for p in participaciones)
        
        # Gastos creados (pagados por el usuario)
        gastos_creados = Gasto.query.filter_by(pagado_por_id=usuario_id).count()
        
        # Contar pagos
        pagos_realizados = 0
        for participacion in participaciones:
            pagos_realizados += Pago.query.filter_by(gasto_participante_id=participacion.id).count()
        
        return jsonify({
            'estadisticas': {
                'grupos': {
                    'total': total_grupos
                },
                'gastos': {
                    'total_participando': total_gastos,
                    'total_creados': gastos_creados
                },
                'pagos': {
                    'realizados': pagos_realizados,
                    'recibidos': 0  # Simplificado por ahora
                },
                'montos': {
                    'total_gastado': total_participado,
                    'total_debe': total_debe,
                    'total_pagado': total_participado - total_debe,
                    'pendiente_recibir': 0  # Simplificado por ahora
                }
            }
        }), 200
        
    except Exception as e:
        print(f"Error al obtener estadísticas: {str(e)}")
        return jsonify({
            'estadisticas': {
                'grupos': {'total': 0},
                'gastos': {'total_participando': 0, 'total_creados': 0},
                'pagos': {'realizados': 0, 'recibidos': 0},
                'montos': {'total_gastado': 0, 'total_debe': 0, 'total_pagado': 0, 'pendiente_recibir': 0}
            }
        }), 200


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
                            
                            for pago in pagos:
                                try:
                                    if pagador:
                                        actividades.append({
                                            'tipo': 'pago_recibido',
                                            'fecha': pago.fecha_pago.isoformat() if pago.fecha_pago else datetime.utcnow().isoformat(),
                                            'descripcion': f"Pago {pago.estado} de {pagador.primer_nombre} {pagador.primer_apellido} para '{gasto.descripcion}'",
                                            'monto': float(pago.monto or 0),
                                            'estado': pago.estado,
                                            'pago_id': pago.id,
                                            'usuario': f"{pagador.primer_nombre} {pagador.primer_apellido}"
                                        })
                                except Exception as e:
                                    print(f"Error procesando pago recibido individual: {e}")
                                    continue
                        except Exception as e:
                            print(f"Error procesando participación de pago recibido: {e}")
                            continue
                except Exception as e:
                    print(f"Error procesando gasto para pagos recibidos: {e}")
                    continue
        except Exception as e:
            print(f"Error obteniendo pagos recibidos en actividad: {e}")
        
        # Ordenar todas las actividades por fecha
        try:
            actividades.sort(key=lambda x: x['fecha'], reverse=True)
            # Limitar resultados
            actividades = actividades[:limite]
        except Exception as e:
            print(f"Error ordenando actividades: {e}")
        
        return jsonify({'actividades': actividades}), 200
        
    except Exception as e:
        print(f"Error al obtener actividad reciente: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@dashboard_bp.route('/estadisticas-grupo/<int:grupo_id>', methods=['GET'])
@jwt_required()
def obtener_estadisticas_grupo(grupo_id):
    """Obtiene estadísticas específicas de un grupo"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Verificar acceso al grupo
        grupo = Grupo.query.get(grupo_id)
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        # Inicializar contadores
        total_gastos = 0
        monto_total_grupo = Decimal('0')
        monto_usuario_debe = Decimal('0')
        monto_usuario_pagado = Decimal('0')
        gastos_usuario_pagador = 0
        pagos_pendientes = 0
        
        try:
            # Total de gastos en el grupo
            gastos_grupo = Gasto.query.filter_by(grupo_id=grupo_id).all()
            total_gastos = len(gastos_grupo)
            
            # Monto total de gastos en el grupo
            for gasto in gastos_grupo:
                try:
                    monto_total_grupo += gasto.monto_total or Decimal('0')
                    
                    # Contar gastos del usuario como pagador
                    if gasto.pagado_por_id == usuario_id:
                        gastos_usuario_pagador += 1
                except Exception as e:
                    print(f"Error procesando gasto del grupo: {e}")
                    continue
        except Exception as e:
            print(f"Error obteniendo gastos del grupo: {e}")
        
        try:
            # Monto que debe el usuario en este grupo
            participaciones_usuario = GastoParticipante.query.join(Gasto).filter(
                Gasto.grupo_id == grupo_id,
                GastoParticipante.usuario_id == usuario_id
            ).all()
            
            for participacion in participaciones_usuario:
                try:
                    if not participacion.pagado:
                        monto_usuario_debe += participacion.monto_asignado or Decimal('0')
                    
                    # Monto que ha pagado el usuario
                    pagos = Pago.query.filter_by(gasto_participante_id=participacion.id).all()
                    for pago in pagos:
                        try:
                            if pago.estado == 'confirmado':
                                monto_usuario_pagado += pago.monto or Decimal('0')
                        except Exception as e:
                            print(f"Error procesando pago del usuario: {e}")
                            continue
                except Exception as e:
                    print(f"Error procesando participación del usuario: {e}")
                    continue
        except Exception as e:
            print(f"Error obteniendo participaciones del usuario: {e}")
        
        try:
            # Pagos pendientes de confirmar (si es administrador)
            if grupo.creador_id == usuario_id:
                gastos_grupo_admin = Gasto.query.filter_by(grupo_id=grupo_id).all()
                for gasto in gastos_grupo_admin:
                    try:
                        participaciones = GastoParticipante.query.filter_by(gasto_id=gasto.id).all()
                        for participacion in participaciones:
                            try:
                                pagos_pend = Pago.query.filter_by(
                                    gasto_participante_id=participacion.id,
                                    estado='pendiente'
                                ).all()
                                pagos_pendientes += len(pagos_pend)
                            except Exception as e:
                                print(f"Error contando pagos pendientes: {e}")
                                continue
                    except Exception as e:
                        print(f"Error procesando gasto para pagos pendientes: {e}")
                        continue
        except Exception as e:
            print(f"Error obteniendo pagos pendientes: {e}")
        
        # Resumen por miembro del grupo
        miembros_resumen = []
        try:
            for miembro in grupo.miembros:
                try:
                    monto_debe_miembro = Decimal('0')
                    monto_pagado_miembro = Decimal('0')
                    gastos_creados_miembro = 0
                    
                    # Participaciones del miembro en el grupo
                    participaciones_miembro = GastoParticipante.query.join(Gasto).filter(
                        Gasto.grupo_id == grupo_id,
                        GastoParticipante.usuario_id == miembro.id
                    ).all()
                    
                    for participacion in participaciones_miembro:
                        try:
                            if not participacion.pagado:
                                monto_debe_miembro += participacion.monto_asignado or Decimal('0')
                            
                            # Pagos del miembro
                            pagos = Pago.query.filter_by(gasto_participante_id=participacion.id).all()
                            for pago in pagos:
                                try:
                                    if pago.estado == 'confirmado':
                                        monto_pagado_miembro += pago.monto or Decimal('0')
                                except Exception as e:
                                    print(f"Error procesando pago del miembro: {e}")
                                    continue
                        except Exception as e:
                            print(f"Error procesando participación del miembro: {e}")
                            continue
                    
                    # Gastos creados por el miembro
                    gastos_creados_miembro = Gasto.query.filter_by(
                        grupo_id=grupo_id,
                        pagado_por_id=miembro.id
                    ).count()
                    
                    miembros_resumen.append({
                        'usuario_id': miembro.id,
                        'nombre': f"{miembro.primer_nombre} {miembro.primer_apellido}",
                        'correo': miembro.correo,
                        'monto_debe': float(monto_debe_miembro),
                        'monto_pagado': float(monto_pagado_miembro),
                        'gastos_creados': gastos_creados_miembro,
                        'balance': float(monto_pagado_miembro - monto_debe_miembro)
                    })
                except Exception as e:
                    print(f"Error procesando miembro {miembro.id}: {e}")
                    continue
        except Exception as e:
            print(f"Error obteniendo resumen de miembros: {e}")
        
        return jsonify({
            'estadisticas_grupo': {
                'grupo_id': grupo_id,
                'nombre_grupo': grupo.nombre,
                'total_gastos': total_gastos,
                'monto_total': float(monto_total_grupo),
                'usuario_debe': float(monto_usuario_debe),
                'usuario_pagado': float(monto_usuario_pagado),
                'gastos_creados_usuario': gastos_usuario_pagador,
                'pagos_pendientes': pagos_pendientes,
                'es_administrador': grupo.creador_id == usuario_id,
                'miembros': miembros_resumen
            }
        }), 200
        
    except Exception as e:
        print(f"Error al obtener estadísticas del grupo: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@dashboard_bp.route('/resumen-mensual', methods=['GET'])
@jwt_required()
def obtener_resumen_mensual():
    """Obtiene un resumen de los últimos meses"""
    try:
        usuario_id = int(get_jwt_identity())
        meses = request.args.get('meses', 6, type=int)  # Por defecto 6 meses
        
        fecha_inicio = datetime.utcnow() - timedelta(days=30 * meses)
        
        # Diccionarios para agrupar por mes
        gastos_por_mes = {}
        pagos_por_mes = {}
        
        try:
            # Obtener gastos del período
            participaciones = GastoParticipante.query.filter_by(usuario_id=usuario_id).all()
            
            for participacion in participaciones:
                try:
                    gasto = Gasto.query.get(participacion.gasto_id)
                    if gasto and gasto.fecha_creacion and gasto.fecha_creacion >= fecha_inicio:
                        mes_key = gasto.fecha_creacion.strftime('%Y-%m')
                        
                        if mes_key not in gastos_por_mes:
                            gastos_por_mes[mes_key] = {
                                'total_gastado': 0,
                                'num_gastos': 0
                            }
                        
                        gastos_por_mes[mes_key]['total_gastado'] += float(participacion.monto_asignado or 0)
                        gastos_por_mes[mes_key]['num_gastos'] += 1
                except Exception as e:
                    print(f"Error procesando gasto mensual: {e}")
                    continue
        except Exception as e:
            print(f"Error obteniendo gastos mensuales: {e}")
        
        try:
            # Obtener pagos del período
            participaciones_con_pagos = GastoParticipante.query.filter_by(usuario_id=usuario_id).all()
            
            for participacion in participaciones_con_pagos:
                try:
                    pagos = Pago.query.filter_by(gasto_participante_id=participacion.id).all()
                    
                    for pago in pagos:
                        try:
                            if (pago.fecha_pago and pago.fecha_pago >= fecha_inicio 
                                and pago.estado == 'confirmado'):
                                mes_key = pago.fecha_pago.strftime('%Y-%m')
                                
                                if mes_key not in pagos_por_mes:
                                    pagos_por_mes[mes_key] = {
                                        'total_pagado': 0,
                                        'num_pagos': 0
                                    }
                                
                                pagos_por_mes[mes_key]['total_pagado'] += float(pago.monto or 0)
                                pagos_por_mes[mes_key]['num_pagos'] += 1
                        except Exception as e:
                            print(f"Error procesando pago mensual: {e}")
                            continue
                except Exception as e:
                    print(f"Error procesando participación para pagos mensuales: {e}")
                    continue
        except Exception as e:
            print(f"Error obteniendo pagos mensuales: {e}")
        
        # Formatear datos para gráficos
        resumen_gastos = [
            {
                'mes': mes,
                'total_gastado': datos['total_gastado'],
                'num_gastos': datos['num_gastos']
            }
            for mes, datos in sorted(gastos_por_mes.items())
        ]
        
        resumen_pagos = [
            {
                'mes': mes,
                'total_pagado': datos['total_pagado'],
                'num_pagos': datos['num_pagos']
            }
            for mes, datos in sorted(pagos_por_mes.items())
        ]
        
        return jsonify({
            'resumen_mensual': {
                'gastos': resumen_gastos,
                'pagos': resumen_pagos,
                'periodo': f"{fecha_inicio.strftime('%Y-%m')} a {datetime.utcnow().strftime('%Y-%m')}"
            }
        }), 200
        
    except Exception as e:
        print(f"Error al obtener resumen mensual: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@dashboard_bp.route('/balance-general', methods=['GET'])
@jwt_required()
def obtener_balance_general():
    """Obtiene el balance general del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        
        balance_grupos = []
        total_debe = 0
        total_le_deben = 0
        
        try:
            # Obtener todos los grupos del usuario
            usuario = Usuario.query.get(usuario_id)
            if not usuario:
                return jsonify({'error': 'Usuario no encontrado'}), 404
            
            grupos = usuario.grupos
            
            for grupo in grupos:
                try:
                    debe = Decimal('0')
                    pagado = Decimal('0')
                    le_deben = Decimal('0')
                    
                    # Lo que debe el usuario en este grupo
                    participaciones_usuario = GastoParticipante.query.join(Gasto).filter(
                        Gasto.grupo_id == grupo.id,
                        GastoParticipante.usuario_id == usuario_id
                    ).all()
                    
                    for participacion in participaciones_usuario:
                        try:
                            if not participacion.pagado:
                                debe += participacion.monto_asignado or Decimal('0')
                            
                            # Lo que ha pagado
                            pagos = Pago.query.filter_by(gasto_participante_id=participacion.id).all()
                            for pago in pagos:
                                try:
                                    if pago.estado == 'confirmado':
                                        pagado += pago.monto or Decimal('0')
                                except Exception as e:
                                    print(f"Error procesando pago del usuario: {e}")
                                    continue
                        except Exception as e:
                            print(f"Error procesando participación del usuario: {e}")
                            continue
                    
                    # Lo que le deben al usuario en este grupo (si creó gastos)
                    gastos_usuario = Gasto.query.filter_by(
                        grupo_id=grupo.id,
                        pagado_por_id=usuario_id
                    ).all()
                    
                    for gasto in gastos_usuario:
                        try:
                            participaciones_otros = GastoParticipante.query.filter(
                                GastoParticipante.gasto_id == gasto.id,
                                GastoParticipante.usuario_id != usuario_id
                            ).all()
                            
                            for participacion in participaciones_otros:
                                try:
                                    if not participacion.pagado:
                                        le_deben += participacion.monto_asignado or Decimal('0')
                                except Exception as e:
                                    print(f"Error procesando participación de otros: {e}")
                                    continue
                        except Exception as e:
                            print(f"Error procesando gasto del usuario: {e}")
                            continue
                    
                    balance_grupos.append({
                        'grupo_id': grupo.id,
                        'nombre_grupo': grupo.nombre,
                        'debe': float(debe),
                        'pagado': float(pagado),
                        'le_deben': float(le_deben),
                        'balance_neto': float(le_deben - debe)
                    })
                    
                    total_debe += float(debe)
                    total_le_deben += float(le_deben)
                    
                except Exception as e:
                    print(f"Error procesando grupo {grupo.id}: {e}")
                    continue
        except Exception as e:
            print(f"Error obteniendo grupos del usuario: {e}")
        
        # Balance general
        balance_general = total_le_deben - total_debe
        
        return jsonify({
            'balance': {
                'balance_general': balance_general,
                'total_debe': total_debe,
                'total_le_deben': total_le_deben,
                'balance_por_grupo': balance_grupos
            }
        }), 200
        
    except Exception as e:
        print(f"Error al obtener balance general: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500