# DiviPay - Gestión de Gastos Compartidos

DiviPay es una aplicación web completa para gestionar gastos compartidos entre grupos de personas. Ideal para viajes, viviendas compartidas, actividades grupales y cualquier situación donde se necesite dividir gastos de manera organizada y transparente.

## 🚀 Características Principales

### 👤 Gestión de Usuarios
- **Registro completo:** Nombres, apellidos, tipo de documento (CC, CE, Pasaporte, PEP), correo, teléfono
- **Verificación por correo:** Código de 6 dígitos enviado automáticamente
- **Roles de usuario:** Usuario normal y Administrador
- **Autenticación segura:** JWT tokens con manejo automático

### 👥 Gestión de Grupos
- **Crear grupos:** Para organizar gastos por contexto (viaje, casa, etc.)
- **Invitaciones por correo:** Códigos únicos de 8 caracteres con expiración
- **Gestión de miembros:** Agregar, eliminar, y administrar participantes
- **Roles en grupo:** Creador/administrador vs miembros normales

### 💰 Sistema de Gastos
- **Registro detallado:** Título, descripción, monto, fecha, categoría
- **División personalizada:** Porcentajes específicos para cada participante
- **Categorías predefinidas:** Alimentación, transporte, alojamiento, entretenimiento, etc.
- **Cálculo automático:** Montos exactos según porcentajes

### 💳 Sistema de Pagos
- **Pagos flexibles:** Los usuarios eligen cuánto pagar
- **Número de referencia:** Para seguimiento bancario
- **Flujo de confirmación:** Pendiente → Confirmado/Rechazado por administrador
- **Seguimiento completo:** Estado de pagos por participante

### 🛠 Panel de Administración
- **Dashboard con estadísticas:** Usuarios, grupos, gastos, pagos
- **Gestión completa:** CRUD de todas las entidades
- **Estados de pago:** Confirmar, rechazar, agregar notas
- **Reportes detallados:** Actividad del sistema

## 🏗 Arquitectura

### Backend - Python Flask
- **API RESTful** con endpoints organizados por funcionalidad
- **Base de datos SQLAlchemy** con SQLite (configurable a PostgreSQL/MySQL)
- **Autenticación JWT** con manejo de tokens
- **Envío de correos** automático con Flask-Mail
- **Validaciones robustas** en todas las operaciones
- **Documentación API** incluida

### Frontend - React + Vite
- **SPA (Single Page Application)** con navegación fluida
- **Context API** para gestión de autenticación
- **React Router** con rutas protegidas
- **Axios** para comunicación con API
- **Componentes funcionales** con hooks
- **Interfaces sin estilos** enfocadas en funcionalidad

## 📁 Estructura del Proyecto

```
divipay/
├── backend/                 # API Python Flask
│   ├── app/
│   │   ├── __init__.py     # Configuración de Flask
│   │   ├── modelos.py      # Modelos de base de datos
│   │   └── rutas/          # Endpoints organizados
│   │       ├── autenticacion.py
│   │       ├── grupos.py
│   │       ├── gastos.py
│   │       ├── pagos.py
│   │       └── admin.py
│   ├── requirements.txt    # Dependencias Python
│   ├── .env               # Variables de entorno
│   └── run.py             # Archivo principal
├── frontend/               # Aplicación React
│   ├── src/
│   │   ├── context/       # Context API
│   │   ├── pages/         # Componentes de página
│   │   ├── services/      # Configuración API
│   │   └── App.jsx        # Componente principal
│   ├── package.json       # Dependencias Node.js
│   └── vite.config.js     # Configuración Vite
└── README.md              # Este archivo
```

## 🚀 Instalación y Ejecución

### Prerrequisitos
- Python 3.8+
- Node.js 16+
- npm o yarn

### 1. Configurar Backend

```bash
# Navegar al directorio backend
cd backend

# Crear entorno virtual
python -m venv venv

# Activar entorno virtual
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Instalar dependencias
pip install -r requirements.txt

# Configurar variables de entorno
# Editar archivo .env con tus datos de correo

# Ejecutar servidor
python run.py
```

El backend estará en: http://localhost:5000

### 2. Configurar Frontend

```bash
# Navegar al directorio frontend
cd frontend

# Instalar dependencias
npm install

# Ejecutar servidor de desarrollo
npm run dev
```

El frontend estará en: http://localhost:5173

## 👤 Cuentas de Prueba

### Administrador (creado automáticamente)
- **Correo:** admin@divipay.com
- **Contraseña:** admin123

### Usuario Normal
Crear nueva cuenta mediante registro en la aplicación.

## 🔧 Configuración

### Variables de Entorno (Backend)
Edita `backend/.env`:

```env
SECRET_KEY=tu_clave_secreta_muy_segura
JWT_SECRET_KEY=tu_jwt_clave_secreta
DATABASE_URL=sqlite:///divipay.db

# Configuración de correo Gmail
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=tu_correo@gmail.com
MAIL_PASSWORD=tu_contraseña_de_aplicacion

FRONTEND_URL=http://localhost:5173
```

### Configuración de Correo
Para envío automático de códigos:

1. **Gmail:** Habilita verificación en 2 pasos y genera contraseña de aplicación
2. **Outlook/Hotmail:** Configura autenticación moderna
3. **Otros proveedores:** Ajusta MAIL_SERVER y MAIL_PORT

## 📋 Flujo de Uso

1. **Registro:** Usuario se registra con datos completos
2. **Verificación:** Recibe código por correo y verifica cuenta
3. **Login:** Inicia sesión y es dirigido al dashboard según su rol
4. **Crear Grupo:** Usuario crea grupo para organizar gastos
5. **Invitar Miembros:** Envía invitaciones por correo con códigos
6. **Registrar Gastos:** Crea gastos y define porcentajes por participante
7. **Realizar Pagos:** Usuarios pagan su parte con referencia bancaria
8. **Confirmar Pagos:** Administrador del grupo confirma o rechaza pagos
9. **Seguimiento:** Todos pueden ver el estado actualizado de gastos y pagos

## 🔒 Seguridad

- **Autenticación JWT** con expiración de tokens
- **Validación de entrada** en backend y frontend
- **CORS configurado** para conexiones seguras
- **Verificación por correo** obligatoria
- **Rutas protegidas** por autenticación y roles
- **Sanitización de datos** en todas las operaciones

## 🌐 API Endpoints

### Autenticación
- `POST /api/auth/registro` - Registrar usuario
- `POST /api/auth/verificar-codigo` - Verificar código
- `POST /api/auth/login` - Iniciar sesión

### Grupos  
- `GET /api/grupos/` - Listar grupos
- `POST /api/grupos/` - Crear grupo
- `POST /api/grupos/{id}/invitar` - Enviar invitación

### Gastos
- `POST /api/gastos/` - Registrar gasto
- `GET /api/gastos/grupo/{id}` - Gastos del grupo

### Pagos
- `POST /api/pagos/participante/{id}` - Registrar pago
- `PUT /api/pagos/{id}/confirmar` - Confirmar pago

### Administración
- `GET /api/admin/dashboard` - Estadísticas
- `GET /api/admin/usuarios` - Gestionar usuarios

## 🚧 Próximas Mejoras

- [ ] Interfaz de usuario con estilos modernos
- [ ] Notificaciones en tiempo real
- [ ] Exportación de reportes PDF/Excel
- [ ] Integración con APIs de pago
- [ ] App móvil React Native
- [ ] Sistema de notificaciones push
- [ ] Análisis de gastos con gráficos
- [ ] Múltiples monedas
- [ ] Recordatorios automáticos de pago

## 💻 Tecnologías Utilizadas

### Backend
- Python 3.8+
- Flask 2.3
- SQLAlchemy (ORM)
- Flask-JWT-Extended (autenticación)
- Flask-Mail (correos)
- Flask-CORS (CORS)
- MySQL

### Frontend
- React 18
- Vite (bundler)
- React Router DOM (navegación)
- Axios (HTTP client)
- Context API (estado global)

## 📝 Licencia

Este proyecto está desarrollado para fines educativos y demostrativos.

## 👨‍💻 Desarrollador

Desarrollado como sistema completo de gestión de gastos compartidos con todas las funcionalidades requeridas implementadas.

---

**DiviPay - Divide gastos, multiplica la tranquilidad** 💰✨