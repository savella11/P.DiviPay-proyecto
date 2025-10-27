from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from flask_mail import Message
from app import db, mail
from app.modelos import Usuario
from datetime import datetime
import re

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/test', methods=['GET'])
def test_auth_endpoint():
    """Endpoint de prueba sin autenticación"""
    return jsonify({'mensaje': 'Endpoint de auth funcionando', 'timestamp': datetime.now().isoformat()}), 200

@auth_bp.route('/test-token', methods=['GET'])
@jwt_required()
def test_token():
    """Endpoint de prueba para verificar JWT"""
    try:
        usuario_id_str = get_jwt_identity()
        usuario_id = int(usuario_id_str) if usuario_id_str else None
        print(f"DEBUG test-token: Usuario ID string = {usuario_id_str}, int = {usuario_id}")
        return jsonify({
            'mensaje': 'Token JWT válido',
            'usuario_id_string': usuario_id_str,
            'usuario_id_int': usuario_id,
            'timestamp': datetime.now().isoformat()
        }), 200
    except Exception as e:
        print(f"ERROR en test-token: {e}")
        return jsonify({'error': str(e)}), 500

def validar_correo(correo):
    """Valida formato de correo electrónico"""
    patron = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(patron, correo) is not None

def validar_telefono(telefono):
    """Valida formato de teléfono (10 dígitos)"""
    patron = r'^\d{10}$'
    return re.match(patron, telefono) is not None

def enviar_codigo_verificacion(correo, codigo):
    """Envía código de verificación por correo"""
    try:
        msg = Message(
            subject='DiviPay - Código de Verificación',
            recipients=[correo],
            body=f'''
            ¡Bienvenido a DiviPay!
            
            Tu código de verificación es: {codigo}
            
            Este código expira en 1 hora.
            
            Si no solicitaste este código, puedes ignorar este mensaje.
            
            Equipo DiviPay
            '''
        )
        mail.send(msg)
        return True
    except Exception as e:
        print(f"Error enviando correo: {e}")
        return False

@auth_bp.route('/registro', methods=['POST'])
def registro():
    try:
        datos = request.get_json()
        
        # Validar campos requeridos
        campos_requeridos = [
            'primer_nombre', 'primer_apellido', 'tipo_documento', 
            'numero_documento', 'correo', 'telefono', 'contraseña'
        ]
        
        for campo in campos_requeridos:
            if not datos.get(campo):
                return jsonify({'error': f'El campo {campo} es requerido'}), 400
        
        # Validar tipo de documento
        tipos_validos = ['CC', 'CE', 'Pasaporte', 'PEP']
        if datos['tipo_documento'] not in tipos_validos:
            return jsonify({'error': 'Tipo de documento no válido'}), 400
        
        # Validar formato de correo
        if not validar_correo(datos['correo']):
            return jsonify({'error': 'Formato de correo inválido'}), 400
        
        # Validar formato de teléfono
        if not validar_telefono(datos['telefono']):
            return jsonify({'error': 'El teléfono debe tener 10 dígitos'}), 400
        
        # Verificar si el usuario ya existe
        if Usuario.query.filter_by(correo=datos['correo']).first():
            return jsonify({'error': 'El correo ya está registrado'}), 400
        
        if Usuario.query.filter_by(numero_documento=datos['numero_documento']).first():
            return jsonify({'error': 'El número de documento ya está registrado'}), 400
        
        # Validar contraseña (mínimo 6 caracteres)
        if len(datos['contraseña']) < 6:
            return jsonify({'error': 'La contraseña debe tener al menos 6 caracteres'}), 400
        
        # Crear nuevo usuario
        nuevo_usuario = Usuario(
            primer_nombre=datos['primer_nombre'],
            segundo_nombre=datos.get('segundo_nombre'),
            primer_apellido=datos['primer_apellido'],
            segundo_apellido=datos.get('segundo_apellido'),
            tipo_documento=datos['tipo_documento'],
            numero_documento=datos['numero_documento'],
            correo=datos['correo'].lower(),
            telefono=datos['telefono'],
            rol=datos.get('rol', 'usuario')  # Por defecto es usuario
        )
        
        nuevo_usuario.establecer_contraseña(datos['contraseña'])
        codigo = nuevo_usuario.generar_codigo_verificacion()
        
        # Guardar en base de datos
        db.session.add(nuevo_usuario)
        db.session.commit()
        
        # Enviar código de verificación
        if enviar_codigo_verificacion(nuevo_usuario.correo, codigo):
            return jsonify({
                'mensaje': 'Usuario registrado exitosamente. Revisa tu correo para el código de verificación.',
                'usuario_id': nuevo_usuario.id
            }), 201
        else:
            return jsonify({
                'mensaje': 'Usuario registrado pero hubo un error enviando el código de verificación',
                'usuario_id': nuevo_usuario.id
            }), 201
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@auth_bp.route('/verificar-codigo', methods=['POST'])
def verificar_codigo():
    try:
        datos = request.get_json()
        
        if not datos.get('usuario_id') or not datos.get('codigo'):
            return jsonify({'error': 'Usuario ID y código son requeridos'}), 400
        
        usuario = Usuario.query.get(datos['usuario_id'])
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        if usuario.verificado:
            return jsonify({'mensaje': 'Usuario ya verificado'}), 200
        
        if usuario.es_codigo_valido(datos['codigo']):
            usuario.verificado = True
            usuario.codigo_verificacion = None
            usuario.codigo_expiracion = None
            db.session.commit()
            
            return jsonify({'mensaje': 'Código verificado exitosamente'}), 200
        else:
            return jsonify({'error': 'Código inválido o expirado'}), 400
            
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@auth_bp.route('/reenviar-codigo', methods=['POST'])
def reenviar_codigo():
    try:
        datos = request.get_json()
        
        if not datos.get('usuario_id'):
            return jsonify({'error': 'Usuario ID es requerido'}), 400
        
        usuario = Usuario.query.get(datos['usuario_id'])
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        if usuario.verificado:
            return jsonify({'mensaje': 'Usuario ya verificado'}), 200
        
        codigo = usuario.generar_codigo_verificacion()
        db.session.commit()
        
        if enviar_codigo_verificacion(usuario.correo, codigo):
            return jsonify({'mensaje': 'Código reenviado exitosamente'}), 200
        else:
            return jsonify({'error': 'Error enviando código de verificación'}), 500
            
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        datos = request.get_json()
        
        if not datos.get('correo') or not datos.get('contraseña'):
            return jsonify({'error': 'Correo y contraseña son requeridos'}), 400
        
        usuario = Usuario.query.filter_by(correo=datos['correo'].lower()).first()
        
        if not usuario or not usuario.verificar_contraseña(datos['contraseña']):
            return jsonify({'error': 'Credenciales inválidas'}), 401
        
        if not usuario.verificado:
            return jsonify({
                'error': 'Usuario no verificado',
                'usuario_id': usuario.id,
                'requiere_verificacion': True
            }), 401
        
        if not usuario.activo:
            return jsonify({'error': 'Usuario desactivado'}), 401
        
        # Crear token de acceso (identity debe ser string)
        token_acceso = create_access_token(identity=str(usuario.id))
        
        return jsonify({
            'mensaje': 'Login exitoso',
            'token': token_acceso,
            'usuario': usuario.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@auth_bp.route('/perfil', methods=['GET'])
@jwt_required()
def obtener_perfil():
    """Obtiene el perfil del usuario actual - Versión simplificada"""
    try:
        # Obtener el ID del usuario del token JWT (convertir a int)
        usuario_id = get_jwt_identity()
        if usuario_id:
            usuario_id = int(usuario_id)
        
        print(f"DEBUG: Usuario ID del token en perfil: {usuario_id}")
        
        if not usuario_id:
            print("ERROR: No hay usuario_id en el token")
            return jsonify({'error': 'Token inválido o expirado'}), 401
            
        # Buscar el usuario en la base de datos
        usuario = Usuario.query.get(usuario_id)
        
        if not usuario:
            print(f"ERROR: Usuario {usuario_id} no encontrado en la base de datos")
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        print(f"DEBUG: Usuario encontrado para perfil: {usuario.correo}")
        
        if not usuario.activo:
            print(f"ERROR: Usuario {usuario_id} está inactivo")
            return jsonify({'error': 'Usuario inactivo'}), 403
        
        # Obtener datos del usuario sin información sensible
        usuario_data = {
            'id': usuario.id,
            'primer_nombre': usuario.primer_nombre,
            'segundo_nombre': usuario.segundo_nombre,
            'primer_apellido': usuario.primer_apellido,
            'segundo_apellido': usuario.segundo_apellido,
            'tipo_documento': usuario.tipo_documento,
            'numero_documento': usuario.numero_documento,
            'correo': usuario.correo,
            'telefono': usuario.telefono,
            'rol': usuario.rol,
            'verificado': usuario.verificado,
            'fecha_creacion': usuario.fecha_creacion.isoformat() if usuario.fecha_creacion else None,
            'activo': usuario.activo
        }
        
        print(f"DEBUG: Enviando datos de usuario: {usuario_data['correo']}")
        return jsonify({'usuario': usuario_data}), 200
        
    except Exception as e:
        print(f"ERROR en obtener_perfil: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Error interno del servidor'}), 500

@auth_bp.route('/actualizar-perfil', methods=['PUT'])
@jwt_required()
def actualizar_perfil():
    try:
        usuario_id = get_jwt_identity()
        usuario = Usuario.query.get(usuario_id)
        
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        datos = request.get_json()
        
        # Campos que se pueden actualizar
        campos_actualizables = [
            'primer_nombre', 'segundo_nombre', 'primer_apellido', 
            'segundo_apellido', 'telefono'
        ]
        
        for campo in campos_actualizables:
            if campo in datos:
                setattr(usuario, campo, datos[campo])
        
        # Validar teléfono si se proporciona
        if 'telefono' in datos and not validar_telefono(datos['telefono']):
            return jsonify({'error': 'El teléfono debe tener 10 dígitos'}), 400
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Perfil actualizado exitosamente',
            'usuario': usuario.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500

@auth_bp.route('/cambiar-contraseña', methods=['PUT'])
@jwt_required()
def cambiar_contraseña():
    try:
        usuario_id = get_jwt_identity()
        usuario = Usuario.query.get(usuario_id)
        
        if not usuario:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        datos = request.get_json()
        
        if not datos.get('contraseña_actual') or not datos.get('contraseña_nueva'):
            return jsonify({'error': 'Contraseña actual y nueva son requeridas'}), 400
        
        if not usuario.verificar_contraseña(datos['contraseña_actual']):
            return jsonify({'error': 'Contraseña actual incorrecta'}), 400
        
        if len(datos['contraseña_nueva']) < 6:
            return jsonify({'error': 'La nueva contraseña debe tener al menos 6 caracteres'}), 400
        
        usuario.establecer_contraseña(datos['contraseña_nueva'])
        db.session.commit()
        
        return jsonify({'mensaje': 'Contraseña actualizada exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Error interno del servidor: {str(e)}'}), 500