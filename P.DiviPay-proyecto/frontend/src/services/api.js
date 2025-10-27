import axios from 'axios';

// Configuración base de la API
const API_BASE_URL = 'http://localhost:5000/api';

// Crear instancia de axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token de autenticación
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  console.log('API Request:', config.url, 'Token presente:', !!token);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('Token enviado (primeros 20 chars):', token.substring(0, 20) + '...');
  } else {
    console.log('NO HAY TOKEN - Request sin autenticación');
  }
  return config;
});

// Interceptor para manejar errores de respuesta
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Servicios de autenticación
export const authService = {
  registro: (datosUsuario) => api.post('/auth/registro', datosUsuario),
  verificarCodigo: (usuarioId, codigo) => api.post('/auth/verificar-codigo', { usuario_id: usuarioId, codigo }),
  reenviarCodigo: (usuarioId) => api.post('/auth/reenviar-codigo', { usuario_id: usuarioId }),
  login: (correo, contraseña) => api.post('/auth/login', { correo, contraseña }),
  obtenerPerfil: () => api.get('/auth/perfil'),
  actualizarPerfil: (datos) => api.put('/auth/actualizar-perfil', datos),
  cambiarContraseña: (datos) => api.put('/auth/cambiar-contraseña', datos),
};

// Servicios de usuarios
export const usuariosService = {
  obtenerPerfil: () => api.get('/auth/perfil'),
  actualizarPerfil: (datos) => api.put('/auth/actualizar-perfil', datos),
  cambiarPassword: (datos) => api.put('/auth/cambiar-contraseña', datos),
  obtenerEstadisticas: () => api.get('/usuarios/estadisticas'),
  obtenerActividad: () => api.get('/usuarios/actividad'),
};

// Servicios de grupos
export const gruposService = {
  obtenerGrupos: () => api.get('/grupos/'),
  crearGrupo: (datos) => api.post('/grupos/', datos),
  obtenerGrupo: (id) => api.get(`/grupos/${id}`),
  actualizarGrupo: (id, datos) => api.put(`/grupos/${id}`, datos),
  eliminarGrupo: (id) => api.delete(`/grupos/${id}`),
  invitarUsuario: (id, correo) => api.post(`/grupos/${id}/invitar`, { correo }),
  unirseGrupo: (codigoInvitacion) => api.post('/grupos/unirse', { codigo_invitacion: codigoInvitacion }),
  obtenerMiembros: (id) => api.get(`/grupos/${id}/miembros`),
  eliminarMiembro: (grupoId, usuarioId) => api.delete(`/grupos/${grupoId}/miembros/${usuarioId}`),
  salirGrupo: (id) => api.post(`/grupos/${id}/salir`),
  obtenerInvitaciones: (id) => api.get(`/grupos/${id}/invitaciones`),
  obtenerInvitacionesGrupo: (id) => api.get(`/grupos/${id}/invitaciones`),
  obtenerMisInvitaciones: () => api.get('/grupos/mis-invitaciones'),
  cancelarInvitacion: (grupoId, invitacionId) => api.delete(`/grupos/${grupoId}/invitaciones/${invitacionId}`),
};

// Servicios de gastos
export const gastosService = {
  obtenerGastosGrupo: (grupoId) => api.get(`/gastos/grupo/${grupoId}`),
  crearGasto: (datos) => api.post('/gastos/', datos),
  obtenerGasto: (id) => api.get(`/gastos/${id}`),
  actualizarGasto: (id, datos) => api.put(`/gastos/${id}`, datos),
  eliminarGasto: (id) => api.delete(`/gastos/${id}`),
  obtenerMisGastos: () => api.get('/gastos/mis-gastos'),
  obtenerResumenGrupo: (grupoId) => api.get(`/gastos/resumen/${grupoId}`),
  obtenerCategorias: () => api.get('/gastos/categorias'),
};

// Servicios de pagos
export const pagosService = {
  registrarPago: (datos) => api.post('/pagos/', datos),
  crearPago: (participanteId, datos) => api.post(`/pagos/participante/${participanteId}`, datos),
  obtenerMisPagos: () => api.get('/pagos/mis-pagos'),
  obtenerPagosUsuario: (filtros) => api.get('/pagos/usuario', { params: filtros }),
  obtenerPagosGrupo: (grupoId) => api.get(`/pagos/grupo/${grupoId}`),
  obtenerPagosGasto: (gastoId) => api.get(`/gastos/${gastoId}/pagos`),
  confirmarPago: (id) => api.put(`/pagos/${id}/confirmar`),
  rechazarPago: (id, motivo) => api.put(`/pagos/${id}/rechazar`, { motivo_rechazo: motivo }),
  obtenerPago: (id) => api.get(`/pagos/${id}`),
  eliminarPago: (id) => api.delete(`/pagos/${id}`),
  obtenerPagosPendientes: () => api.get('/pagos/pendientes'),
};

// Servicios de administración
export const adminService = {
  obtenerDashboard: () => api.get('/admin/dashboard'),
  
  // Usuarios CRUD
  obtenerUsuarios: (params) => api.get('/admin/usuarios', { params }),
  actualizarUsuario: (id, datos) => api.put(`/admin/usuarios/${id}`, datos),
  eliminarUsuario: (id) => api.delete(`/admin/usuarios/${id}`),
  
  // Grupos CRUD
  obtenerGruposAdmin: (params) => api.get('/admin/grupos', { params }),
  actualizarGrupoAdmin: (id, datos) => api.put(`/admin/grupos/${id}`, datos),
  eliminarGrupoAdmin: (id) => api.delete(`/admin/grupos/${id}`),
  
  // Gastos CRUD
  obtenerGastosAdmin: (params) => api.get('/admin/gastos', { params }),
  actualizarGastoAdmin: (id, datos) => api.put(`/admin/gastos/${id}`, datos),
  eliminarGastoAdmin: (id) => api.delete(`/admin/gastos/${id}`),
  
  // Pagos CRUD
  obtenerPagosAdmin: (params) => api.get('/admin/pagos', { params }),
  actualizarEstadoPago: (id, estado, notas) => api.put(`/admin/pagos/${id}/estado`, { estado, notas }),
  
  // Invitaciones CRUD
  obtenerInvitacionesAdmin: (params) => api.get('/admin/invitaciones', { params }),
  eliminarInvitacionAdmin: (id) => api.delete(`/admin/invitaciones/${id}`)
};

// Servicios de dashboard (simplificado - estadísticas removidas)
export const dashboardService = {
  // Solo mantenemos un endpoint básico por compatibilidad
  obtenerInfoBasica: () => api.get('/dashboard/estadisticas'),
};

// Servicios de notificaciones
export const notificacionesService = {
  obtenerNotificaciones: () => api.get('/notificaciones'),
  obtenerResumen: () => api.get('/notificaciones/resumen'),
  marcarLeida: (notificacionId) => api.post(`/notificaciones/marcar-leida/${notificacionId}`),
  obtenerConfiguracion: () => api.get('/notificaciones/configuracion'),
  actualizarConfiguracion: (config) => api.put('/notificaciones/configuracion', config),
};

// Servicios de reportes
export const reportesService = {
  test: () => api.get('/reportes/test'),
  obtenerResumenMensual: (mes, año) => api.get(`/reportes/mensual?mes=${mes}&año=${año}`),
  exportarExcel: (tipo, fechaInicio, fechaFin) => 
    api.get(`/reportes/export/excel?tipo=${tipo}&fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`, {
      responseType: 'blob'
    }),
  obtenerBalanceDetallado: (grupoId) => 
    api.get(`/reportes/balance-grupo/${grupoId || ''}`),
  obtenerEstadisticasAvanzadas: () => api.get('/reportes/estadisticas-avanzadas'),
  obtenerGastosDetallados: (fechaInicio, fechaFin) => 
    api.get(`/reportes/gastos?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`),
  obtenerPagosDetallados: (fechaInicio, fechaFin) => 
    api.get(`/reportes/pagos?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`),
};

export default api;