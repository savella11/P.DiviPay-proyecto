from app import crear_app, db
import os

# Crear la aplicación
app = crear_app()

@app.route('/')
def index():
    return {
        'mensaje': 'DiviPay API funcionando correctamente',
        'version': '1.0.0',
        'documentacion': '/api/docs'
    }

@app.route('/api/docs')
def documentacion():
    return {
        'endpoints': {
            'autenticacion': {
                'POST /api/auth/registro': 'Registrar nuevo usuario',
                'POST /api/auth/verificar-codigo': 'Verificar código de correo',
                'POST /api/auth/reenviar-codigo': 'Reenviar código de verificación',
                'POST /api/auth/login': 'Iniciar sesión',
                'GET /api/auth/perfil': 'Obtener perfil del usuario',
                'PUT /api/auth/actualizar-perfil': 'Actualizar perfil',
                'PUT /api/auth/cambiar-contraseña': 'Cambiar contraseña'
            },
            'grupos': {
                'GET /api/grupos/': 'Obtener grupos del usuario',
                'POST /api/grupos/': 'Crear nuevo grupo',
                'GET /api/grupos/{id}': 'Obtener información del grupo',
                'PUT /api/grupos/{id}': 'Actualizar grupo',
                'POST /api/grupos/{id}/invitar': 'Invitar usuario al grupo',
                'POST /api/grupos/unirse': 'Unirse a grupo con código',
                'GET /api/grupos/{id}/miembros': 'Obtener miembros del grupo',
                'DELETE /api/grupos/{id}/miembros/{usuario_id}': 'Eliminar miembro',
                'POST /api/grupos/{id}/salir': 'Salir del grupo'
            },
            'gastos': {
                'GET /api/gastos/grupo/{id}': 'Obtener gastos del grupo',
                'POST /api/gastos/': 'Crear nuevo gasto',
                'GET /api/gastos/{id}': 'Obtener información del gasto',
                'PUT /api/gastos/{id}': 'Actualizar gasto',
                'DELETE /api/gastos/{id}': 'Eliminar gasto',
                'GET /api/gastos/mis-gastos': 'Obtener mis participaciones',
                'GET /api/gastos/resumen/{grupo_id}': 'Resumen de gastos del grupo',
                'GET /api/gastos/categorias': 'Obtener categorías disponibles'
            },
            'pagos': {
                'POST /api/pagos/participante/{id}': 'Crear pago',
                'GET /api/pagos/mis-pagos': 'Obtener mis pagos',
                'GET /api/pagos/grupo/{id}': 'Obtener pagos del grupo',
                'PUT /api/pagos/{id}/confirmar': 'Confirmar pago',
                'PUT /api/pagos/{id}/rechazar': 'Rechazar pago',
                'GET /api/pagos/{id}': 'Obtener información del pago',
                'DELETE /api/pagos/{id}': 'Eliminar pago',
                'GET /api/pagos/pendientes': 'Obtener pagos pendientes'
            },
            'admin': {
                'GET /api/admin/dashboard': 'Dashboard de administración',
                'GET /api/admin/usuarios': 'Obtener todos los usuarios',
                'PUT /api/admin/usuarios/{id}': 'Actualizar usuario',
                'GET /api/admin/grupos': 'Obtener todos los grupos',
                'PUT /api/admin/grupos/{id}': 'Actualizar grupo',
                'GET /api/admin/gastos': 'Obtener todos los gastos',
                'GET /api/admin/pagos': 'Obtener todos los pagos',
                'PUT /api/admin/pagos/{id}/estado': 'Actualizar estado del pago',
                'GET /api/admin/invitaciones': 'Obtener todas las invitaciones'
            }
        },
        'autenticacion': 'Usar header: Authorization: Bearer {token}',
        'tipos_documento': ['CC', 'CE', 'Pasaporte', 'PEP'],
        'roles': ['admin', 'usuario'],
        'estados_pago': ['pendiente', 'confirmado', 'rechazado']
    }

if __name__ == '__main__':
    with app.app_context():
        try:
            # Intentar conectar a MySQL y crear todas las tablas
            db.create_all()
            print("✅ Conexión a MySQL exitosa - Tablas creadas/verificadas")
            
            # Crear usuario administrador por defecto si no existe
            from app.modelos import Usuario
            admin_existente = Usuario.query.filter_by(correo='admin@divipay.com').first()
            
            if not admin_existente:
                admin = Usuario(
                    primer_nombre='Administrador',
                    primer_apellido='DiviPay',
                    tipo_documento='CC',
                    numero_documento='00000000',
                    correo='admin@divipay.com',
                    telefono='0000000000',
                    rol='admin',
                    verificado=True
                )
                admin.establecer_contraseña('admin123')
                db.session.add(admin)
                db.session.commit()
                print("Usuario administrador creado: admin@divipay.com / admin123")
            else:
                print("Usuario administrador ya existe: admin@divipay.com")
                
        except Exception as e:
            print(f"❌ Error de conexión a MySQL: {e}")
            print("\n📋 Para configurar MySQL:")
            print("1. Instalar MySQL Server")
            print("2. Ejecutar: mysql -u root -p < setup_mysql.sql")
            print("3. Actualizar credenciales en .env si es necesario")
            exit(1)
    
    # Ejecutar la aplicación
    print("🚀 Iniciando servidor DiviPay en http://localhost:5000")
    app.run(debug=False, host='0.0.0.0', port=5000)