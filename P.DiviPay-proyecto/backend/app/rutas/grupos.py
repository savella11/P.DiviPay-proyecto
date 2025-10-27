from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_mail import Message
from app import db, mail
from app.modelos import Usuario, Grupo, Invitacion, Gasto, GastoParticipante
from datetime import datetime

grupos_bp = Blueprint('grupos', __name__)

@grupos_bp.route('/test', methods=['GET'])
def test_endpoint():
    """Endpoint de prueba sin autenticación"""
    return jsonify({'mensaje': 'Endpoint de grupos funcionando', 'timestamp': datetime.now().isoformat()}), 200

def enviar_invitacion_grupo(correo_destinatario, nombre_grupo, codigo_invitacion, nombre_invitador):
    """Envía invitación para unirse a un grupo por correo"""
    try:
        msg = Message(
            subject=f'DiviPay - Invitación al grupo {nombre_grupo}',
            recipients=[correo_destinatario],
            body=f'''
            ¡Hola!
            
            {nombre_invitador} te ha invitado a unirte al grupo "{nombre_grupo}" en DiviPay.
            
            Para unirte al grupo, usa el siguiente código de invitación: {codigo_invitacion}
            
            Si ya tienes una cuenta en DiviPay, simplemente inicia sesión y ve a "Unirse a Grupo".
            Si no tienes cuenta, regístrate primero en DiviPay.
            
            Este código de invitación expira en 7 días.
            
            ¡Equipo DiviPay!
            '''
        )
        mail.send(msg)
        return True
    except Exception as e:
        print(f"Error enviando invitación: {e}")
        return False

@grupos_bp.route('/', methods=['GET'])
@jwt_required()
def obtener_grupos():
    """Obtiene todos los grupos del usuario actual"""
    try:
        # Obtener ID del usuario del token JWT (convertir a int)
        usuario_id = get_jwt_identity()
        if isinstance(usuario_id, str):
            usuario_id = int(usuario_id)
        
        print(f"DEBUG: Usuario ID del token: {usuario_id}")
        
        if not usuario_id:
            print("ERROR: No hay usuario_id en el token")
            return jsonify({'error': 'Token inválido o expirado'}), 401
            
        # Verificar que el usuario existe
        usuario = Usuario.query.get(usuario_id)
        if not usuario:
            print(f"ERROR: Usuario {usuario_id} no encontrado en la base de datos")
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        print(f"DEBUG: Usuario encontrado: {usuario.correo}")
        
        if not usuario.activo:
            print(f"ERROR: Usuario {usuario_id} está inactivo")
            return jsonify({'error': 'Usuario inactivo'}), 403
        
        # Obtener grupos donde el usuario es miembro
        grupos = usuario.grupos.filter_by(activo=True).all()
        print(f"DEBUG: Grupos encontrados: {len(grupos)}")
        
        grupos_info = []
        for grupo in grupos:
            grupo_dict = grupo.to_dict()
            grupo_dict['es_creador'] = grupo.creador_id == usuario_id
            grupo_dict['es_administrador'] = grupo.creador_id == usuario_id  # Por ahora solo el creador es admin
            grupos_info.append(grupo_dict)
            print(f"DEBUG: Grupo {grupo.nombre} - Creador: {grupo.creador_id}, Usuario: {usuario_id}")
        
        print(f"DEBUG: Devolviendo {len(grupos_info)} grupos")
        return jsonify({'grupos': grupos_info}), 200
        
    except Exception as e:
        print(f"ERROR en obtener_grupos: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@grupos_bp.route('/', methods=['POST'])
@jwt_required()
def crear_grupo():
    """Crea un nuevo grupo"""
    try:
        usuario_id = get_jwt_identity()
        print(f"DEBUG - Crear grupo: usuario_id del token: {usuario_id}")
        
        # Convertir a entero si es string
        if isinstance(usuario_id, str):
            usuario_id = int(usuario_id)
        
        datos = request.get_json()
        print(f"DEBUG - Datos recibidos: {datos}")
        
        if not datos or not datos.get('nombre'):
            return jsonify({'error': 'El nombre del grupo es requerido'}), 400
        
        # Verificar que el usuario existe
        usuario = Usuario.query.get(usuario_id)
        if not usuario:
            print(f"ERROR: Usuario {usuario_id} no encontrado")
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        if not usuario.activo:
            print(f"ERROR: Usuario {usuario_id} está inactivo")
            return jsonify({'error': 'Usuario inactivo'}), 403
        
        print(f"DEBUG - Creando grupo para usuario: {usuario.correo}")
        
        # Crear el nuevo grupo
        nuevo_grupo = Grupo(
            nombre=datos['nombre'].strip(),
            descripcion=datos.get('descripcion', '').strip() if datos.get('descripcion') else None,
            creador_id=usuario_id
        )
        
        print(f"DEBUG - Grupo creado: {nuevo_grupo.nombre}")
        
        db.session.add(nuevo_grupo)
        db.session.flush()  # Para obtener el ID del grupo
        
        print(f"DEBUG - Grupo guardado con ID: {nuevo_grupo.id}")
        
        # Agregar al creador como miembro del grupo
        nuevo_grupo.miembros.append(usuario)
        
        db.session.commit()
        
        print(f"DEBUG - Grupo completado. Miembros: {len(nuevo_grupo.miembros)}")
        
        grupo_dict = nuevo_grupo.to_dict()
        grupo_dict['es_creador'] = True
        grupo_dict['es_administrador'] = True
        
        print(f"DEBUG - Retornando grupo: {grupo_dict}")
        
        return jsonify({
            'mensaje': 'Grupo creado exitosamente',
            'grupo': grupo_dict
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"ERROR al crear grupo: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>', methods=['GET'])
@jwt_required()
def obtener_grupo(grupo_id):
    """Obtiene información detallada de un grupo"""
    try:
        usuario_id = get_jwt_identity()
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        grupo_dict = grupo.to_dict()
        grupo_dict['es_creador'] = grupo.creador_id == usuario_id
        grupo_dict['miembros'] = [miembro.to_dict() for miembro in grupo.miembros]
        
        return jsonify({'grupo': grupo_dict}), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>', methods=['PUT'])
@jwt_required()
def actualizar_grupo(grupo_id):
    """Actualiza información del grupo (solo creador)"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        if grupo.creador_id != usuario_id:
            return jsonify({'error': 'Solo el creador puede modificar el grupo'}), 403
        
        datos = request.get_json()
        
        if 'nombre' in datos and datos['nombre'].strip():
            grupo.nombre = datos['nombre'].strip()
        
        if 'descripcion' in datos:
            grupo.descripcion = datos['descripcion'].strip() if datos['descripcion'] else None
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Grupo actualizado exitosamente',
            'grupo': grupo.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>', methods=['DELETE'])
@jwt_required()
def eliminar_grupo(grupo_id):
    """Elimina un grupo (solo creador)"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        if grupo.creador_id != usuario_id:
            return jsonify({'error': 'Solo el creador puede eliminar el grupo'}), 403
        
        # Verificar si hay gastos pendientes
        gastos_pendientes = any(
            any(not participante.pagado for participante in gasto.participantes)
            for gasto in grupo.gastos
        )
        
        if gastos_pendientes:
            return jsonify({'error': 'No se puede eliminar el grupo porque hay gastos pendientes de pago'}), 400
        
        # Eliminar grupo (las relaciones se eliminan automáticamente por cascade)
        db.session.delete(grupo)
        db.session.commit()
        
        return jsonify({'mensaje': 'Grupo eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>/miembros', methods=['GET'])
@jwt_required()
def obtener_miembros(grupo_id):
    """Obtiene la lista de miembros del grupo"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        miembros = []
        for miembro in grupo.miembros:
            miembro_dict = miembro.to_dict()
            miembro_dict['es_creador'] = miembro.id == grupo.creador_id
            miembros.append(miembro_dict)
        
        return jsonify({
            'miembros': miembros,
            'total': len(miembros)
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>/miembros/<int:miembro_id>', methods=['DELETE'])
@jwt_required()
def eliminar_miembro(grupo_id, miembro_id):
    """Elimina un miembro del grupo (solo creador)"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        if grupo.creador_id != usuario_id:
            return jsonify({'error': 'Solo el creador puede eliminar miembros'}), 403
        
        if miembro_id == usuario_id:
            return jsonify({'error': 'No puedes eliminarte a ti mismo del grupo'}), 400
        
        miembro = Usuario.query.get(miembro_id)
        if not miembro or miembro not in grupo.miembros:
            return jsonify({'error': 'El usuario no es miembro del grupo'}), 404
        
        # Verificar si el miembro tiene gastos pendientes
        gastos_pendientes = db.session.query(GastoParticipante).join(Gasto).filter(
            Gasto.grupo_id == grupo_id,
            GastoParticipante.usuario_id == miembro_id,
            GastoParticipante.pagado == False
        ).first()
        
        if gastos_pendientes:
            return jsonify({'error': 'No se puede eliminar al miembro porque tiene gastos pendientes de pago'}), 400
        
        grupo.miembros.remove(miembro)
        db.session.commit()
        
        return jsonify({'mensaje': 'Miembro eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500
        
        if 'nombre' in datos:
            if not datos['nombre']:
                return jsonify({'error': 'El nombre del grupo no puede estar vacío'}), 400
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

@grupos_bp.route('/<int:grupo_id>/invitar', methods=['POST'])
@jwt_required()
def invitar_usuario(grupo_id):
    """Invita un usuario al grupo por correo electrónico"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo (puede invitar cualquier miembro)
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        datos = request.get_json()
        correo_invitado = datos.get('correo')
        
        if not correo_invitado:
            return jsonify({'error': 'El correo del invitado es requerido'}), 400
        
        # Verificar si el usuario ya es miembro
        usuario_existente = Usuario.query.filter_by(correo=correo_invitado.lower()).first()
        if usuario_existente and usuario_existente in grupo.miembros:
            return jsonify({'error': 'El usuario ya es miembro del grupo'}), 400
        
        # Verificar si ya existe una invitación pendiente
        invitacion_existente = Invitacion.query.filter_by(
            grupo_id=grupo_id,
            correo=correo_invitado.lower(),
            usado=False
        ).first()
        
        if invitacion_existente and invitacion_existente.es_valida():
            return jsonify({'error': 'Ya existe una invitación pendiente para este correo'}), 400
        
        # Crear nueva invitación
        nueva_invitacion = Invitacion(
            grupo_id=grupo_id,
            correo=correo_invitado.lower(),
            invitado_por_id=usuario_id
        )
        
        db.session.add(nueva_invitacion)
        db.session.commit()
        
        # Enviar correo de invitación
        nombre_completo = f"{usuario.primer_nombre} {usuario.primer_apellido}"
        if enviar_invitacion_grupo(
            correo_invitado, 
            grupo.nombre, 
            nueva_invitacion.codigo,
            nombre_completo
        ):
            return jsonify({
                'mensaje': 'Invitación enviada exitosamente',
                'codigo_invitacion': nueva_invitacion.codigo
            }), 201
        else:
            return jsonify({
                'mensaje': 'Invitación creada pero hubo un error enviando el correo',
                'codigo_invitacion': nueva_invitacion.codigo
            }), 201
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/unirse', methods=['POST'])
@jwt_required()
def unirse_grupo():
    """Se une a un grupo usando código de invitación"""
    try:
        usuario_id = int(get_jwt_identity())
        datos = request.get_json()
        
        codigo_invitacion = datos.get('codigo_invitacion')
        if not codigo_invitacion:
            return jsonify({'error': 'El código de invitación es requerido'}), 400
        
        invitacion = Invitacion.query.filter_by(codigo=codigo_invitacion).first()
        
        if not invitacion:
            return jsonify({'error': 'Código de invitación inválido'}), 404
        
        if not invitacion.es_valida():
            return jsonify({'error': 'El código de invitación ha expirado o ya fue utilizado'}), 400
        
        usuario = Usuario.query.get(usuario_id)
        grupo = invitacion.grupo
        
        # Verificar si el usuario ya es miembro
        if usuario in grupo.miembros:
            return jsonify({'error': 'Ya eres miembro de este grupo'}), 400
        
        # Verificar que el correo de la invitación coincida con el del usuario
        if invitacion.correo != usuario.correo:
            return jsonify({'error': 'Esta invitación no es para tu correo'}), 403
        
        # Agregar usuario al grupo
        grupo.miembros.append(usuario)
        
        # Marcar invitación como utilizada
        invitacion.usado = True
        invitacion.fecha_utilizacion = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'mensaje': f'Te has unido exitosamente al grupo "{grupo.nombre}"',
            'grupo': grupo.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>/salir', methods=['POST'])
@jwt_required()
def salir_grupo(grupo_id):
    """Permite a un usuario salir del grupo"""
    try:
        usuario_id = get_jwt_identity()
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        usuario = Usuario.query.get(usuario_id)
        
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No eres miembro de este grupo'}), 400
        
        if usuario.id == grupo.creador_id:
            return jsonify({'error': 'El creador no puede salir del grupo. Debe transferir la administración primero'}), 400
        
        grupo.miembros.remove(usuario)
        db.session.commit()
        
        return jsonify({'mensaje': 'Has salido del grupo exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>/invitaciones', methods=['GET'])
@jwt_required()
def obtener_invitaciones(grupo_id):
    """Obtiene las invitaciones pendientes del grupo (miembros del grupo)"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        # Verificar que el usuario sea miembro del grupo
        usuario = Usuario.query.get(usuario_id)
        if usuario not in grupo.miembros:
            return jsonify({'error': 'No tienes acceso a este grupo'}), 403
        
        invitaciones = Invitacion.query.filter_by(grupo_id=grupo_id).all()
        
        return jsonify({
            'invitaciones': [inv.to_dict() for inv in invitaciones]
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/<int:grupo_id>/invitaciones/<int:invitacion_id>', methods=['DELETE'])
@jwt_required()
def cancelar_invitacion(grupo_id, invitacion_id):
    """Cancela una invitación pendiente (solo creador del grupo)"""
    try:
        usuario_id = int(get_jwt_identity())
        grupo = Grupo.query.get(grupo_id)
        
        if not grupo:
            return jsonify({'error': 'Grupo no encontrado'}), 404
        
        if grupo.creador_id != usuario_id:
            return jsonify({'error': 'Solo el creador puede cancelar invitaciones'}), 403
        
        invitacion = Invitacion.query.filter_by(
            id=invitacion_id,
            grupo_id=grupo_id
        ).first()
        
        if not invitacion:
            return jsonify({'error': 'Invitación no encontrada'}), 404
        
        if invitacion.usado:
            return jsonify({'error': 'No se puede cancelar una invitación ya utilizada'}), 400
        
        db.session.delete(invitacion)
        db.session.commit()
        
        return jsonify({'mensaje': 'Invitación cancelada exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@grupos_bp.route('/mis-invitaciones', methods=['GET'])
@jwt_required()
def obtener_mis_invitaciones():
    """Obtiene las invitaciones enviadas y recibidas del usuario"""
    try:
        usuario_id = int(get_jwt_identity())
        usuario = Usuario.query.get(usuario_id)
        
        # Invitaciones enviadas por el usuario
        invitaciones_enviadas = Invitacion.query.filter_by(invitado_por_id=usuario_id).all()
        
        # Invitaciones recibidas para el usuario
        invitaciones_recibidas = Invitacion.query.filter_by(
            correo=usuario.correo,
            usado=False
        ).all()
        
        resultado = {
            'enviadas': [],
            'recibidas': []
        }
        
        for inv in invitaciones_enviadas:
            inv_dict = inv.to_dict()
            inv_dict['grupo_nombre'] = inv.grupo.nombre
            resultado['enviadas'].append(inv_dict)
        
        for inv in invitaciones_recibidas:
            if inv.es_valida():  # Solo mostrar invitaciones válidas
                inv_dict = inv.to_dict()
                inv_dict['grupo_nombre'] = inv.grupo.nombre
                inv_dict['invitado_por_nombre'] = f"{inv.invitado_por.primer_nombre} {inv.invitado_por.primer_apellido}"
                resultado['recibidas'].append(inv_dict)
        
        return jsonify(resultado), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500