# DiviPay Backend

API RESTful desarrollada con Python Flask para la gestión de gastos compartidos.

## Características

- Autenticación con JWT
- Registro de usuarios con verificación por correo
- Gestión de grupos con invitaciones
- Sistema de gastos con porcentajes personalizados
- Sistema de pagos con confirmaciones
- Panel de administración completo
- Envío de correos automático

## Instalación

1. **Crear entorno virtual:**
```bash
python -m venv venv
```

2. **Activar entorno virtual:**
```bash
# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

3. **Instalar dependencias:**
```bash
pip install -r requirements.txt
```

4. **Configurar variables de entorno:**
Edita el archivo `.env` con tus configuraciones:
```
SECRET_KEY=tu_clave_secreta_muy_segura
JWT_SECRET_KEY=tu_jwt_clave_secreta
DATABASE_URL=sqlite:///divipay.db

# Configuración de correo (Gmail)
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=tu_correo@gmail.com
MAIL_PASSWORD=tu_contraseña_de_aplicacion

FRONTEND_URL=http://localhost:5173
```

5. **Ejecutar la aplicación:**
```bash
python run.py
```

La API estará disponible en: http://localhost:5000

## Usuario Administrador por Defecto

Al ejecutar por primera vez, se crea automáticamente:
- Correo: admin@divipay.com
- Contraseña: admin123

## Estructura del Proyecto

```
backend/
├── app/
│   ├── __init__.py          # Configuración de la aplicación
│   ├── modelos.py           # Modelos de base de datos
│   └── rutas/
│       ├── autenticacion.py # Rutas de auth
│       ├── grupos.py        # Rutas de grupos
│       ├── gastos.py        # Rutas de gastos
│       ├── pagos.py         # Rutas de pagos
│       └── admin.py         # Rutas de admin
├── .env                     # Variables de entorno
├── requirements.txt         # Dependencias
└── run.py                  # Archivo principal
```

## API Endpoints

### Autenticación
- `POST /api/auth/registro` - Registrar usuario
- `POST /api/auth/verificar-codigo` - Verificar código de correo
- `POST /api/auth/login` - Iniciar sesión
- `GET /api/auth/perfil` - Obtener perfil

### Grupos
- `GET /api/grupos/` - Obtener grupos del usuario
- `POST /api/grupos/` - Crear grupo
- `POST /api/grupos/{id}/invitar` - Invitar al grupo
- `POST /api/grupos/unirse` - Unirse con código

### Gastos
- `POST /api/gastos/` - Crear gasto
- `GET /api/gastos/grupo/{id}` - Gastos del grupo
- `GET /api/gastos/resumen/{id}` - Resumen del grupo

### Pagos
- `POST /api/pagos/participante/{id}` - Crear pago
- `PUT /api/pagos/{id}/confirmar` - Confirmar pago
- `GET /api/pagos/pendientes` - Pagos pendientes

### Administración
- `GET /api/admin/dashboard` - Estadísticas
- `GET /api/admin/usuarios` - Gestión de usuarios
- `GET /api/admin/grupos` - Gestión de grupos
- `GET /api/admin/pagos` - Gestión de pagos

## Configuración de Correo

Para envío de códigos de verificación e invitaciones:

1. **Gmail:** Genera una contraseña de aplicación
2. **Outlook:** Configura autenticación de dos factores
3. **Otros:** Ajusta MAIL_SERVER y MAIL_PORT según el proveedor

## Base de Datos

SQLite por defecto. Para cambiar a PostgreSQL/MySQL:

```
DATABASE_URL=postgresql://usuario:contraseña@localhost/divipay
DATABASE_URL=mysql://usuario:contraseña@localhost/divipay
```

## Desarrollo

- Las tablas se crean automáticamente al ejecutar
- Los errores se muestran en consola
- CORS configurado para http://localhost:5173

## Producción

1. Cambiar SECRET_KEY y JWT_SECRET_KEY
2. Usar base de datos externa
3. Configurar servidor de correo confiable
4. Activar HTTPS
5. Configurar variables de entorno seguras