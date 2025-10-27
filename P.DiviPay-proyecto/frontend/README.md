# DiviPay Frontend

Aplicación web desarrollada con React + Vite para la gestión de gastos compartidos.

## Características

- Registro e inicio de sesión de usuarios
- Verificación por código de correo
- Dashboard diferenciado por roles (usuario/admin)
- Gestión de grupos con invitaciones
- Registro de gastos con porcentajes personalizados
- Sistema de pagos con seguimiento
- Panel de administración completo
- Navegación protegida por autenticación

## Instalación

1. **Instalar dependencias:**
```bash
npm install
```

2. **Configurar la API:**
El frontend está configurado para conectarse al backend en:
`http://localhost:5000/api`

Si necesitas cambiar la URL, edita `src/services/api.js`:
```javascript
const API_BASE_URL = 'http://tu-backend-url/api';
```

3. **Ejecutar en desarrollo:**
```bash
npm run dev
```

La aplicación estará disponible en: http://localhost:5173

## Estructura del Proyecto

```
frontend/src/
├── context/
│   └── AuthContext.jsx     # Contexto de autenticación
├── pages/
│   ├── Login.jsx           # Página de login
│   ├── Registro.jsx        # Página de registro
│   ├── VerificarCodigo.jsx # Verificación de correo
│   ├── Dashboard.jsx       # Dashboard de usuario
│   ├── AdminDashboard.jsx  # Dashboard de admin
│   ├── Grupos.jsx          # Lista de grupos
│   ├── CrearGrupo.jsx      # Crear nuevo grupo
│   ├── UnirseGrupo.jsx     # Unirse con código
│   ├── Gastos.jsx          # Lista de gastos
│   └── CrearGasto.jsx      # Registrar gasto
├── services/
│   └── api.js              # Configuración de API
├── App.jsx                 # Componente principal
└── main.jsx               # Punto de entrada
```

## Funcionalidades Implementadas

### Autenticación
- ✅ Registro con validación de datos
- ✅ Verificación por código de correo
- ✅ Inicio de sesión
- ✅ Gestión de tokens JWT
- ✅ Rutas protegidas por autenticación
- ✅ Redirección automática según rol

### Gestión de Grupos
- ✅ Crear grupos
- ✅ Listar grupos del usuario
- ✅ Unirse a grupos con código de invitación
- ✅ Ver detalles de grupos
- ✅ Salir de grupos (usuarios normales)

### Gestión de Gastos
- ✅ Registrar nuevos gastos
- ✅ Dividir gastos con porcentajes personalizados
- ✅ Ver lista de gastos donde participa
- ✅ Seguimiento de pagos pendientes

### Panel de Administración
- ✅ Dashboard con estadísticas
- ✅ Vista general del sistema
- ✅ Acceso restringido a administradores

## Cuentas de Prueba

### Usuario Administrador
- Correo: admin@divipay.com
- Contraseña: admin123

### Crear Usuario Normal
1. Ve a "Registro"
2. Completa el formulario
3. Verifica el código de correo
4. Inicia sesión

## Desarrollo

### Scripts Disponibles
```bash
npm run dev      # Servidor de desarrollo
npm run build    # Construir para producción
npm run preview  # Previsualizar build de producción
```

### Dependencias Principales
- React 18
- React Router DOM (navegación)
- Axios (peticiones HTTP)
- Vite (bundler y dev server)

## Características Técnicas

### Gestión de Estado
- Context API para autenticación
- Estado local con hooks para componentes

### Navegación
- React Router con rutas protegidas
- Redirección automática según autenticación
- Navegación diferenciada por rol

### API Integration
- Axios con interceptores para tokens
- Manejo automático de errores 401
- Configuración centralizada de endpoints

### Validaciones
- Validación de formularios en frontend
- Mensajes de error del backend
- Retroalimentación visual al usuario

## Próximas Funcionalidades

Las siguientes páginas están preparadas pero requieren implementación completa:

- Detalles de grupo con gestión de miembros
- Invitación de usuarios por correo
- Detalles de gastos individuales
- Sistema de pagos completo
- Gestión de perfil de usuario
- Páginas de administración detalladas

## Producción

Para construir para producción:

```bash
npm run build
```

Los archivos se generarán en la carpeta `dist/` listos para ser servidos por cualquier servidor web estático.

### Variables de Entorno

Crear archivo `.env` para configuraciones específicas:
```
VITE_API_BASE_URL=https://tu-api-de-produccion.com/api
```

## Consideraciones de Diseño

- **Sin estilos:** La aplicación está desarrollada sin CSS para enfocarse en funcionalidad
- **Componentes funcionales:** Usando hooks exclusivamente
- **Responsive:** Estructura preparada para responsive design
- **Accesibilidad:** Labels y estructura semántica básica implementada+ Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
