from flask import Blueprint, request, jsonify, make_response
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.modelos import Usuario, Grupo, Gasto, GastoParticipante, Pago
from datetime import datetime, timedelta
from sqlalchemy import func
import csv
import io
import json

reportes_bp = Blueprint('reportes', __name__)

@reportes_bp.route('/test', methods=['GET'])
@jwt_required()
def test_reportes():
    """Endpoint de prueba para verificar conexión"""
    try:
        usuario_id = int(get_jwt_identity())
        usuario = Usuario.query.get(usuario_id)
        
        return jsonify({
            'status': 'ok',
            'usuario_id': usuario_id,
            'usuario_nombre': f"{usuario.primer_nombre} {usuario.primer_apellido}" if usuario else 'Usuario no encontrado',
            'timestamp': datetime.now().isoformat()
        }), 200
        
    except Exception as e:
        print(f"Error en test: {str(e)}")
        return jsonify({'error': str(e)}), 500

@reportes_bp.route('/gastos', methods=['GET'])
@jwt_required()
def reporte_gastos():
    """Genera reporte de gastos del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Parámetros de filtrado
        fecha_inicio = request.args.get('fecha_inicio')
        fecha_fin = request.args.get('fecha_fin')
        grupo_id = request.args.get('grupo_id', type=int)
        formato = request.args.get('formato', 'json')  # json, csv
        
        # Verificar si el usuario existe
        usuario = Usuario.query.get(usuario_id)
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        # Query base con manejo de errores mejorado
        try:
            query = db.session.query(
                Gasto.id,
                Gasto.descripcion,
                Gasto.monto,
                Gasto.fecha_creacion,
                Grupo.nombre.label('grupo_nombre'),
                GastoParticipante.monto_asignado,
                GastoParticipante.porcentaje,
                GastoParticipante.pagado,
                Usuario.primer_nombre.label('pagado_por_nombre'),
                Usuario.primer_apellido.label('pagado_por_apellido')
            ).join(GastoParticipante, Gasto.id == GastoParticipante.gasto_id)\
             .join(Grupo, Gasto.grupo_id == Grupo.id)\
             .join(Usuario, Gasto.pagado_por_id == Usuario.id)\
             .filter(GastoParticipante.usuario_id == usuario_id)
            
        except Exception as query_error:
            return jsonify({'error': f'Error en consulta: {str(query_error)}'}), 500
        
        # Aplicar filtros
        if fecha_inicio:
            try:
                fecha_inicio_obj = datetime.fromisoformat(fecha_inicio)
                query = query.filter(Gasto.fecha_creacion >= fecha_inicio_obj)
            except ValueError as date_error:
                return jsonify({'error': 'Formato de fecha_inicio inválido. Use YYYY-MM-DD'}), 400
        
        if fecha_fin:
            try:
                # Para fecha_fin, agregar tiempo al final del día
                fecha_fin_obj = datetime.fromisoformat(fecha_fin + 'T23:59:59') if 'T' not in fecha_fin else datetime.fromisoformat(fecha_fin)
                query = query.filter(Gasto.fecha_creacion <= fecha_fin_obj)
            except ValueError as date_error:
                return jsonify({'error': 'Formato de fecha_fin inválido. Use YYYY-MM-DD'}), 400
        
        if grupo_id:
            query = query.filter(Gasto.grupo_id == grupo_id)
        
        # Ejecutar query
        try:
            gastos = query.order_by(Gasto.fecha_creacion.desc()).all()
        except Exception as exec_error:
            return jsonify({'error': f'Error al ejecutar consulta: {str(exec_error)}'}), 500
        
        # Formatear datos
        gastos_data = []
        total_asignado = 0
        total_pagado = 0
        
        for gasto in gastos:
            try:
                # Calcular total pagado para este gasto
                pagos_confirmados = db.session.query(func.sum(Pago.monto)).join(GastoParticipante).filter(
                    GastoParticipante.gasto_id == gasto.id,
                    GastoParticipante.usuario_id == usuario_id,
                    Pago.estado == 'confirmado'
                ).scalar() or 0
                
                gasto_info = {
                    'id': gasto.id,
                    'descripcion': gasto.descripcion,
                    'monto_total_gasto': float(gasto.monto),
                    'fecha': gasto.fecha_creacion.isoformat(),
                    'grupo': gasto.grupo_nombre,
                    'monto_asignado': float(gasto.monto_asignado),
                    'porcentaje': float(gasto.porcentaje),
                    'monto_pagado': float(pagos_confirmados),
                    'monto_pendiente': float(gasto.monto_asignado) - float(pagos_confirmados),
                    'pagado_completo': gasto.pagado,
                    'pagado_por': f"{gasto.pagado_por_nombre} {gasto.pagado_por_apellido}"
                }
                
                gastos_data.append(gasto_info)
                total_asignado += float(gasto.monto_asignado)
                total_pagado += float(pagos_confirmados)
                
            except Exception as format_error:
                print(f"Error al formatear gasto {gasto.id}: {str(format_error)}")
                continue
        
        resumen = {
            'total_gastos': len(gastos_data),
            'total_asignado': total_asignado,
            'total_pagado': total_pagado,
            'total_pendiente': total_asignado - total_pagado,
            'porcentaje_pagado': (total_pagado / total_asignado * 100) if total_asignado > 0 else 0
        }
        
        if formato == 'csv':
            return generar_csv_gastos(gastos_data, resumen)
        
        response_data = {
            'gastos': gastos_data,
            'resumen': resumen,
            'filtros_aplicados': {
                'fecha_inicio': fecha_inicio,
                'fecha_fin': fecha_fin,
                'grupo_id': grupo_id
            }
        }
        
        return jsonify(response_data), 200
        
    except Exception as e:
        print(f"ERROR: Error al generar reporte de gastos: {str(e)}")
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@reportes_bp.route('/pagos', methods=['GET'])
@jwt_required()
def reporte_pagos():
    """Genera reporte de pagos del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Parámetros de filtrado
        fecha_inicio = request.args.get('fecha_inicio')
        fecha_fin = request.args.get('fecha_fin')
        estado = request.args.get('estado')  # pendiente, confirmado, rechazado
        tipo = request.args.get('tipo', 'todos')  # enviados, recibidos, todos
        formato = request.args.get('formato', 'json')
        
        pagos_data = []
        
        if tipo in ['enviados', 'todos']:
            # Pagos enviados por el usuario
            query_enviados = db.session.query(
                Pago.id,
                Pago.monto,
                Pago.fecha_pago,
                Pago.fecha_confirmacion,
                Pago.numero_referencia,
                Pago.estado,
                Pago.notas,
                Gasto.descripcion.label('gasto_descripcion'),
                Grupo.nombre.label('grupo_nombre'),
                Usuario.primer_nombre.label('receptor_nombre'),
                Usuario.primer_apellido.label('receptor_apellido')
            ).join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
             .join(Gasto, GastoParticipante.gasto_id == Gasto.id)\
             .join(Grupo, Gasto.grupo_id == Grupo.id)\
             .join(Usuario, Gasto.pagado_por_id == Usuario.id)\
             .filter(GastoParticipante.usuario_id == usuario_id)
            
            # Aplicar filtros
            if fecha_inicio:
                try:
                    fecha_inicio_obj = datetime.fromisoformat(fecha_inicio)
                    query_enviados = query_enviados.filter(Pago.fecha_pago >= fecha_inicio_obj)
                except ValueError:
                    return jsonify({'error': 'Formato de fecha_inicio inválido. Use YYYY-MM-DD'}), 400
            if fecha_fin:
                try:
                    fecha_fin_obj = datetime.fromisoformat(fecha_fin + 'T23:59:59') if 'T' not in fecha_fin else datetime.fromisoformat(fecha_fin)
                    query_enviados = query_enviados.filter(Pago.fecha_pago <= fecha_fin_obj)
                except ValueError:
                    return jsonify({'error': 'Formato de fecha_fin inválido. Use YYYY-MM-DD'}), 400
            if estado:
                query_enviados = query_enviados.filter(Pago.estado == estado)
            
            pagos_enviados = query_enviados.order_by(Pago.fecha_pago.desc()).all()
            
            for pago in pagos_enviados:
                pagos_data.append({
                    'id': pago.id,
                    'tipo': 'enviado',
                    'monto': float(pago.monto),
                    'fecha_pago': pago.fecha_pago.isoformat(),
                    'fecha_confirmacion': pago.fecha_confirmacion.isoformat() if pago.fecha_confirmacion else None,
                    'numero_referencia': pago.numero_referencia,
                    'estado': pago.estado,
                    'notas': pago.notas,
                    'gasto': pago.gasto_descripcion,
                    'grupo': pago.grupo_nombre,
                    'contraparte': f"{pago.receptor_nombre} {pago.receptor_apellido}"
                })
        
        if tipo in ['recibidos', 'todos']:
            # Pagos recibidos por el usuario
            query_recibidos = db.session.query(
                Pago.id,
                Pago.monto,
                Pago.fecha_pago,
                Pago.fecha_confirmacion,
                Pago.numero_referencia,
                Pago.estado,
                Pago.notas,
                Gasto.descripcion.label('gasto_descripcion'),
                Grupo.nombre.label('grupo_nombre'),
                Usuario.primer_nombre.label('pagador_nombre'),
                Usuario.primer_apellido.label('pagador_apellido')
            ).join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
             .join(Gasto, GastoParticipante.gasto_id == Gasto.id)\
             .join(Grupo, Gasto.grupo_id == Grupo.id)\
             .join(Usuario, GastoParticipante.usuario_id == Usuario.id)\
             .filter(Gasto.pagado_por_id == usuario_id)
            
            # Aplicar filtros
            if fecha_inicio:
                try:
                    fecha_inicio_obj = datetime.fromisoformat(fecha_inicio)
                    query_recibidos = query_recibidos.filter(Pago.fecha_pago >= fecha_inicio_obj)
                except ValueError:
                    return jsonify({'error': 'Formato de fecha_inicio inválido. Use YYYY-MM-DD'}), 400
            if fecha_fin:
                try:
                    fecha_fin_obj = datetime.fromisoformat(fecha_fin + 'T23:59:59') if 'T' not in fecha_fin else datetime.fromisoformat(fecha_fin)
                    query_recibidos = query_recibidos.filter(Pago.fecha_pago <= fecha_fin_obj)
                except ValueError:
                    return jsonify({'error': 'Formato de fecha_fin inválido. Use YYYY-MM-DD'}), 400
            if estado:
                query_recibidos = query_recibidos.filter(Pago.estado == estado)
            
            pagos_recibidos = query_recibidos.order_by(Pago.fecha_pago.desc()).all()
            
            for pago in pagos_recibidos:
                pagos_data.append({
                    'id': pago.id,
                    'tipo': 'recibido',
                    'monto': float(pago.monto),
                    'fecha_pago': pago.fecha_pago.isoformat(),
                    'fecha_confirmacion': pago.fecha_confirmacion.isoformat() if pago.fecha_confirmacion else None,
                    'numero_referencia': pago.numero_referencia,
                    'estado': pago.estado,
                    'notas': pago.notas,
                    'gasto': pago.gasto_descripcion,
                    'grupo': pago.grupo_nombre,
                    'contraparte': f"{pago.pagador_nombre} {pago.pagador_apellido}"
                })
        
        # Ordenar por fecha
        pagos_data.sort(key=lambda x: x['fecha_pago'], reverse=True)
        
        # Calcular resumen
        total_enviado = sum(p['monto'] for p in pagos_data if p['tipo'] == 'enviado')
        total_recibido = sum(p['monto'] for p in pagos_data if p['tipo'] == 'recibido')
        total_pendiente = sum(p['monto'] for p in pagos_data if p['estado'] == 'pendiente')
        total_confirmado = sum(p['monto'] for p in pagos_data if p['estado'] == 'confirmado')
        
        resumen = {
            'total_pagos': len(pagos_data),
            'total_enviado': total_enviado,
            'total_recibido': total_recibido,
            'total_pendiente': total_pendiente,
            'total_confirmado': total_confirmado,
            'balance_neto': total_recibido - total_enviado
        }
        
        if formato == 'csv':
            return generar_csv_pagos(pagos_data, resumen)
        
        return jsonify({
            'pagos': pagos_data,
            'resumen': resumen,
            'filtros_aplicados': {
                'fecha_inicio': fecha_inicio,
                'fecha_fin': fecha_fin,
                'estado': estado,
                'tipo': tipo
            }
        }), 200
        
    except Exception as e:
        print(f"Error al generar reporte de pagos: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@reportes_bp.route('/balance-grupo/<int:grupo_id>', methods=['GET'])
@jwt_required()
def reporte_balance_grupo(grupo_id):
    """Genera reporte de balance para un grupo específico"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Verificar acceso al grupo
        grupo = Grupo.query.get(grupo_id)
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        formato = request.args.get('formato', 'json')
        
        # Obtener todos los miembros del grupo y sus balances
        miembros_balance = []
        
        for miembro in grupo.miembros:
            # Gastos donde el miembro participó
            gastos_participante = db.session.query(
                func.sum(GastoParticipante.monto_asignado)
            ).join(Gasto).filter(
                Gasto.grupo_id == grupo_id,
                GastoParticipante.usuario_id == miembro.id
            ).scalar() or 0
            
            # Gastos que el miembro pagó (creó)
            gastos_pagados = db.session.query(
                func.sum(Gasto.monto_total)
            ).filter(
                Gasto.grupo_id == grupo_id,
                Gasto.pagado_por_id == miembro.id
            ).scalar() or 0
            
            # Pagos confirmados del miembro
            pagos_realizados = db.session.query(
                func.sum(Pago.monto)
            ).join(GastoParticipante).join(Gasto).filter(
                Gasto.grupo_id == grupo_id,
                GastoParticipante.usuario_id == miembro.id,
                Pago.estado == 'confirmado'
            ).scalar() or 0
            
            # Pagos recibidos por el miembro
            pagos_recibidos = db.session.query(
                func.sum(Pago.monto)
            ).join(GastoParticipante).join(Gasto).filter(
                Gasto.grupo_id == grupo_id,
                Gasto.pagado_por_id == miembro.id,
                Pago.estado == 'confirmado'
            ).scalar() or 0
            
            balance_miembro = {
                'usuario_id': miembro.id,
                'nombre': f"{miembro.primer_nombre} {miembro.primer_apellido}",
                'correo': miembro.correo,
                'gastos_asignados': float(gastos_participante),
                'gastos_pagados_inicialmente': float(gastos_pagados),
                'pagos_realizados': float(pagos_realizados),
                'pagos_recibidos': float(pagos_recibidos),
                'debe_al_grupo': float(gastos_participante) - float(pagos_realizados),
                'le_debe_el_grupo': float(gastos_pagados) - float(pagos_recibidos),
                'balance_neto': (float(gastos_pagados) - float(pagos_recibidos)) - (float(gastos_participante) - float(pagos_realizados))
            }
            
            miembros_balance.append(balance_miembro)
        
        # Calcular totales del grupo
        total_gastos = db.session.query(func.sum(Gasto.monto_total)).filter(
            Gasto.grupo_id == grupo_id
        ).scalar() or 0
        
        total_pagos = db.session.query(func.sum(Pago.monto)).join(GastoParticipante).join(Gasto).filter(
            Gasto.grupo_id == grupo_id,
            Pago.estado == 'confirmado'
        ).scalar() or 0
        
        resumen_grupo = {
            'grupo_id': grupo_id,
            'nombre_grupo': grupo.nombre,
            'total_miembros': len(grupo.miembros),
            'total_gastos': float(total_gastos),
            'total_pagos_confirmados': float(total_pagos),
            'balance_pendiente': float(total_gastos) - float(total_pagos),
            'fecha_generacion': datetime.utcnow().isoformat()
        }
        
        if formato == 'csv':
            return generar_csv_balance_grupo(miembros_balance, resumen_grupo)
        
        return jsonify({
            'resumen_grupo': resumen_grupo,
            'balances_miembros': miembros_balance
        }), 200
        
    except Exception as e:
        print(f"Error al generar reporte de balance del grupo: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@reportes_bp.route('/mensual', methods=['GET'])
@jwt_required()
def reporte_mensual():
    """Genera reporte mensual de actividad del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Parámetros
        año = request.args.get('año', datetime.utcnow().year, type=int)
        mes = request.args.get('mes', datetime.utcnow().month, type=int)
        formato = request.args.get('formato', 'json')
        
        # Fechas del mes
        fecha_inicio = datetime(año, mes, 1)
        if mes == 12:
            fecha_fin = datetime(año + 1, 1, 1)
        else:
            fecha_fin = datetime(año, mes + 1, 1)
        
        # Gastos del mes
        gastos_mes = db.session.query(Gasto, GastoParticipante)\
            .join(GastoParticipante, Gasto.id == GastoParticipante.gasto_id)\
            .filter(
                GastoParticipante.usuario_id == usuario_id,
                Gasto.fecha_creacion >= fecha_inicio,
                Gasto.fecha_creacion < fecha_fin
            ).all()
        
        # Pagos del mes - Buscar pagos del usuario a través de GastoParticipante
        pagos_mes = db.session.query(Pago)\
            .join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
            .filter(
                GastoParticipante.usuario_id == usuario_id,
                Pago.fecha_pago >= fecha_inicio,
                Pago.fecha_pago < fecha_fin
            ).all()
        
        # Procesar datos
        total_gastos_asignados = sum(float(gp.monto_asignado) for _, gp in gastos_mes)
        total_pagos_realizados = sum(float(p.monto) for p in pagos_mes if p.estado == 'confirmado')
        
        gastos_por_grupo = {}
        for gasto, participante in gastos_mes:
            grupo_nombre = gasto.grupo.nombre
            if grupo_nombre not in gastos_por_grupo:
                gastos_por_grupo[grupo_nombre] = {
                    'cantidad': 0,
                    'monto_total': 0
                }
            gastos_por_grupo[grupo_nombre]['cantidad'] += 1
            gastos_por_grupo[grupo_nombre]['monto_total'] += float(participante.monto_asignado)
        
        reporte = {
            'periodo': f"{mes:02d}/{año}",
            'fecha_inicio': fecha_inicio.isoformat(),
            'fecha_fin': fecha_fin.isoformat(),
            'resumen': {
                'total_gastos': len(gastos_mes),
                'total_gastos_asignados': total_gastos_asignados,
                'total_pagos_realizados': total_pagos_realizados,
                'balance_mes': total_pagos_realizados - total_gastos_asignados
            },
            'gastos_por_grupo': gastos_por_grupo,
            'detalle_gastos': [
                {
                    'fecha': gasto.fecha_creacion.isoformat(),
                    'descripcion': gasto.descripcion,
                    'grupo': gasto.grupo.nombre,
                    'monto_asignado': float(participante.monto_asignado),
                    'pagado': participante.pagado
                }
                for gasto, participante in gastos_mes
            ],
            'detalle_pagos': [
                {
                    'fecha': pago.fecha_pago.isoformat(),
                    'monto': float(pago.monto),
                    'estado': pago.estado,
                    'gasto': pago.gasto_participante.gasto.descripcion,
                    'grupo': pago.gasto_participante.gasto.grupo.nombre
                }
                for pago in pagos_mes
            ]
        }
        
        if formato == 'csv':
            return generar_csv_mensual(reporte)
        
        return jsonify(reporte), 200
        
    except Exception as e:
        print(f"Error al generar reporte mensual: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# Funciones auxiliares para generar CSV

def generar_csv_gastos(gastos_data, resumen):
    """Genera CSV para reporte de gastos"""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Encabezados
    writer.writerow([
        'ID', 'Descripción', 'Fecha', 'Grupo', 'Monto Total Gasto', 
        'Monto Asignado', 'Porcentaje', 'Monto Pagado', 'Monto Pendiente', 
        'Pagado Completo', 'Pagado Por'
    ])
    
    # Datos
    for gasto in gastos_data:
        writer.writerow([
            gasto['id'],
            gasto['descripcion'],
            gasto['fecha'],
            gasto['grupo'],
            gasto['monto_total_gasto'],
            gasto['monto_asignado'],
            gasto['porcentaje'],
            gasto['monto_pagado'],
            gasto['monto_pendiente'],
            'Sí' if gasto['pagado_completo'] else 'No',
            gasto['pagado_por']
        ])
    
    # Resumen
    writer.writerow([])
    writer.writerow(['RESUMEN'])
    writer.writerow(['Total Gastos', resumen['total_gastos']])
    writer.writerow(['Total Asignado', resumen['total_asignado']])
    writer.writerow(['Total Pagado', resumen['total_pagado']])
    writer.writerow(['Total Pendiente', resumen['total_pendiente']])
    writer.writerow(['Porcentaje Pagado', f"{resumen['porcentaje_pagado']:.2f}%"])
    
    output.seek(0)
    response = make_response(output.getvalue())
    response.headers['Content-Type'] = 'text/csv'
    response.headers['Content-Disposition'] = 'attachment; filename=reporte_gastos.csv'
    
    return response

def generar_csv_pagos(pagos_data, resumen):
    """Genera CSV para reporte de pagos"""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Encabezados
    writer.writerow([
        'ID', 'Tipo', 'Monto', 'Fecha Pago', 'Fecha Confirmación', 
        'Número Referencia', 'Estado', 'Gasto', 'Grupo', 'Contraparte', 'Notas'
    ])
    
    # Datos
    for pago in pagos_data:
        writer.writerow([
            pago['id'],
            pago['tipo'],
            pago['monto'],
            pago['fecha_pago'],
            pago['fecha_confirmacion'] or '',
            pago['numero_referencia'] or '',
            pago['estado'],
            pago['gasto'],
            pago['grupo'],
            pago['contraparte'],
            pago['notas'] or ''
        ])
    
    # Resumen
    writer.writerow([])
    writer.writerow(['RESUMEN'])
    writer.writerow(['Total Pagos', resumen['total_pagos']])
    writer.writerow(['Total Enviado', resumen['total_enviado']])
    writer.writerow(['Total Recibido', resumen['total_recibido']])
    writer.writerow(['Balance Neto', resumen['balance_neto']])
    
    output.seek(0)
    response = make_response(output.getvalue())
    response.headers['Content-Type'] = 'text/csv'
    response.headers['Content-Disposition'] = 'attachment; filename=reporte_pagos.csv'
    
    return response

def generar_csv_balance_grupo(balances, resumen):
    """Genera CSV para reporte de balance de grupo"""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Información del grupo
    writer.writerow([f"BALANCE DEL GRUPO: {resumen['nombre_grupo']}"])
    writer.writerow([f"Fecha de generación: {resumen['fecha_generacion']}"])
    writer.writerow([])
    
    # Encabezados
    writer.writerow([
        'Miembro', 'Correo', 'Gastos Asignados', 'Gastos Pagados Inicialmente',
        'Pagos Realizados', 'Pagos Recibidos', 'Debe al Grupo', 'Le Debe el Grupo', 'Balance Neto'
    ])
    
    # Datos
    for balance in balances:
        writer.writerow([
            balance['nombre'],
            balance['correo'],
            balance['gastos_asignados'],
            balance['gastos_pagados_inicialmente'],
            balance['pagos_realizados'],
            balance['pagos_recibidos'],
            balance['debe_al_grupo'],
            balance['le_debe_el_grupo'],
            balance['balance_neto']
        ])
    
    output.seek(0)
    response = make_response(output.getvalue())
    response.headers['Content-Type'] = 'text/csv'
    response.headers['Content-Disposition'] = f'attachment; filename=balance_grupo_{resumen["grupo_id"]}.csv'
    
    return response

def generar_csv_mensual(reporte):
    """Genera CSV para reporte mensual"""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Encabezado del reporte
    writer.writerow([f"REPORTE MENSUAL - {reporte['periodo']}"])
    writer.writerow([])
    
    # Resumen
    writer.writerow(['RESUMEN'])
    writer.writerow(['Total Gastos', reporte['resumen']['total_gastos']])
    writer.writerow(['Total Gastos Asignados', reporte['resumen']['total_gastos_asignados']])
    writer.writerow(['Total Pagos Realizados', reporte['resumen']['total_pagos_realizados']])
    writer.writerow(['Balance del Mes', reporte['resumen']['balance_mes']])
    writer.writerow([])
    
    # Gastos por grupo
    writer.writerow(['GASTOS POR GRUPO'])
    writer.writerow(['Grupo', 'Cantidad', 'Monto Total'])
    for grupo, datos in reporte['gastos_por_grupo'].items():
        writer.writerow([grupo, datos['cantidad'], datos['monto_total']])
    writer.writerow([])
    
    # Detalle de gastos
    writer.writerow(['DETALLE DE GASTOS'])
    writer.writerow(['Fecha', 'Descripción', 'Grupo', 'Monto Asignado', 'Pagado'])
    for gasto in reporte['detalle_gastos']:
        writer.writerow([
            gasto['fecha'],
            gasto['descripcion'],
            gasto['grupo'],
            gasto['monto_asignado'],
            'Sí' if gasto['pagado'] else 'No'
        ])
    
    output.seek(0)
    response = make_response(output.getvalue())
    response.headers['Content-Type'] = 'text/csv'
    response.headers['Content-Disposition'] = f'attachment; filename=reporte_mensual_{reporte["periodo"].replace("/", "_")}.csv'
    
    return response

@reportes_bp.route('/estadisticas-avanzadas', methods=['GET'])
@jwt_required()
def estadisticas_avanzadas():
    """Obtiene estadísticas avanzadas del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        
        # Estadísticas de grupos (simplificado)
        grupos_total = 0  # Por ahora 0, se puede mejorar después
        
        # Estadísticas de gastos
        gastos_participando = db.session.query(
            func.count(Gasto.id)
        ).join(GastoParticipante, Gasto.id == GastoParticipante.gasto_id)\
         .filter(GastoParticipante.usuario_id == usuario_id).scalar() or 0
        
        gastos_creados = db.session.query(
            func.count(Gasto.id)
        ).filter(Gasto.pagado_por_id == usuario_id).scalar() or 0
        
        # Estadísticas de pagos
        pagos_realizados = db.session.query(
            func.count(Pago.id)
        ).join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
         .filter(GastoParticipante.usuario_id == usuario_id).scalar() or 0
        
        pagos_recibidos = db.session.query(
            func.count(Pago.id)
        ).join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
         .join(Gasto, GastoParticipante.gasto_id == Gasto.id)\
         .filter(Gasto.pagado_por_id == usuario_id).scalar() or 0
        
        # Estadísticas de montos
        total_gastado = db.session.query(
            func.sum(GastoParticipante.monto_asignado)
        ).filter(GastoParticipante.usuario_id == usuario_id).scalar() or 0.0
        
        total_pagado = db.session.query(
            func.sum(Pago.monto)
        ).join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
         .filter(
            GastoParticipante.usuario_id == usuario_id,
            Pago.estado == 'confirmado'
        ).scalar() or 0.0
        
        # Cantidad que debe recibir
        pendiente_recibir = db.session.query(
            func.sum(Pago.monto)
        ).join(GastoParticipante, Pago.participante_id == GastoParticipante.id)\
         .join(Gasto, GastoParticipante.gasto_id == Gasto.id)\
         .filter(
            Gasto.pagado_por_id == usuario_id,
            Pago.estado == 'pendiente'
        ).scalar() or 0.0
        
        # Cantidad que debe pagar (simplificado)
        total_debe = float(total_gastado) - float(total_pagado)
        if total_debe < 0:
            total_debe = 0.0
        
        estadisticas = {
            'grupos': {
                'total': grupos_total
            },
            'gastos': {
                'total_participando': int(gastos_participando),
                'total_creados': int(gastos_creados)
            },
            'pagos': {
                'realizados': int(pagos_realizados),
                'recibidos': int(pagos_recibidos)
            },
            'montos': {
                'total_gastado': float(total_gastado),
                'total_debe': total_debe,
                'total_pagado': float(total_pagado),
                'pendiente_recibir': float(pendiente_recibir)
            }
        }
        
        return jsonify(estadisticas), 200
        
    except Exception as e:
        print(f"Error al obtener estadísticas avanzadas: {str(e)}")
        return jsonify({'error': 'Error interno del servidor'}), 500