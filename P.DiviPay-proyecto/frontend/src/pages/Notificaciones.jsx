import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificacionesService } from '../services/api';

const TarjetaNotificacion = ({ notificacion, onMarcarLeida, onAccion }) => {
  const tiposIconos = {
    'pago_pendiente': 'fas fa-credit-card',
    'invitacion_grupo': 'fas fa-user-friends', 
    'recordatorio': 'fas fa-bell',
    'pago_confirmado': 'fas fa-check-circle',
    'gasto_agregado': 'fas fa-receipt'
  };

  return (
    <div>
      <div>
        <div>
          <i className={tiposIconos[notificacion.tipo] || 'fas fa-bell'}></i>
        </div>
        
        <div>
          <div>
            <h4>
              {notificacion.titulo}
            </h4>
            <div>
              {!notificacion.leida && (
                <span></span>
              )}
              <span>
                {new Date(notificacion.fecha_creacion).toLocaleDateString()}
              </span>
            </div>
          </div>
          
          <p>
            {notificacion.mensaje}
          </p>
          
          {notificacion.monto && (
            <p>
              ${notificacion.monto.toFixed(2)}
            </p>
          )}
          
          <div>
            {!notificacion.leida && (
              <button
                onClick={() => onMarcarLeida(notificacion.id)}
              >
                Marcar como leída
              </button>
            )}
            
            {/* Acciones específicas por tipo */}
            {notificacion.tipo === 'pago_pendiente' && (
              <button
                onClick={() => onAccion('ver_pago', notificacion)}
              >
                Ver Pago
              </button>
            )}
            
            {notificacion.tipo === 'invitacion_grupo' && (
              <div>
                <button
                  onClick={() => onAccion('aceptar_invitacion', notificacion)}
                >
                  Aceptar
                </button>
                <button
                  onClick={() => onAccion('rechazar_invitacion', notificacion)}
                >
                  Rechazar
                </button>
              </div>
            )}
            
            {notificacion.tipo === 'gasto_agregado' && (
              <button
                onClick={() => onAccion('ver_gasto', notificacion)}
              >
                Ver Gasto
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ConfiguracionNotificaciones = ({ configuracion, onChange, onGuardar }) => (
  <div>
    <h3>Configuración de Notificaciones</h3>
    
    <div>
      <div>
        <div>
          <h4>Pagos Pendientes</h4>
          <p>Recibir notificaciones de pagos que necesitan tu confirmación</p>
        </div>
        <label>
          <input
            type="checkbox"
            checked={configuracion.pagos_pendientes}
            onChange={(e) => onChange('pagos_pendientes', e.target.checked)}
          />
          <div></div>
        </label>
      </div>
      
      <div>
        <div>
          <h4>Invitaciones a Grupos</h4>
          <p>Recibir notificaciones de invitaciones a nuevos grupos</p>
        </div>
        <label>
          <input
            type="checkbox"
            checked={configuracion.invitaciones}
            onChange={(e) => onChange('invitaciones', e.target.checked)}
          />
          <div></div>
        </label>
      </div>
      
      <div>
        <div>
          <h4>Recordatorios</h4>
          <p>Recibir recordatorios de pagos pendientes</p>
        </div>
        <label>
          <input
            type="checkbox"
            checked={configuracion.recordatorios}
            onChange={(e) => onChange('recordatorios', e.target.checked)}
          />
          <div></div>
        </label>
      </div>
      
      <div>
        <div>
          <h4>Nuevos Gastos</h4>
          <p>Recibir notificaciones cuando se agreguen nuevos gastos a tus grupos</p>
        </div>
        <label>
          <input
            type="checkbox"
            checked={configuracion.nuevos_gastos}
            onChange={(e) => onChange('nuevos_gastos', e.target.checked)}
          />
          <div></div>
        </label>
      </div>
    </div>
    
    <div>
      <button
        onClick={onGuardar}
      >
        Guardar Configuración
      </button>
    </div>
  </div>
);

const Notificaciones = () => {
  const navigate = useNavigate();
  const [notificaciones, setNotificaciones] = useState([]);
  const [configuracion, setConfiguracion] = useState({
    pagos_pendientes: true,
    invitaciones: true,
    recordatorios: true,
    nuevos_gastos: true
  });
  const [vistaActiva, setVistaActiva] = useState('todas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargarNotificaciones = useCallback(async () => {
    try {
      setCargando(true);
      setError('');
      
      const response = await notificacionesService.obtenerNotificaciones();
      setNotificaciones(response.data.notificaciones || []);
      
    } catch (error) {
      console.error('Error al cargar notificaciones:', error);
      setError('Error al cargar las notificaciones');
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarConfiguracion = useCallback(async () => {
    try {
      const response = await notificacionesService.obtenerConfiguracion();
      setConfiguracion(response.data.configuracion || configuracion);
    } catch (error) {
      console.error('Error al cargar configuración:', error);
    }
  }, [configuracion]);

  useEffect(() => {
    cargarNotificaciones();
    cargarConfiguracion();
  }, [cargarNotificaciones, cargarConfiguracion]);

  const marcarComoLeida = async (notificacionId) => {
    try {
      await notificacionesService.marcarComoLeida(notificacionId);
      setNotificaciones(prev => 
        prev.map(notif => 
          notif.id === notificacionId 
            ? { ...notif, leida: true }
            : notif
        )
      );
      setMensaje('Notificación marcada como leída');
    } catch (error) {
      console.error('Error al marcar como leída:', error);
      setError('Error al marcar la notificación como leída');
    }
  };

  const marcarTodasComoLeidas = async () => {
    try {
      await notificacionesService.marcarTodasComoLeidas();
      setNotificaciones(prev => 
        prev.map(notif => ({ ...notif, leida: true }))
      );
      setMensaje('Todas las notificaciones marcadas como leídas');
    } catch (error) {
      console.error('Error al marcar todas como leídas:', error);
      setError('Error al marcar todas las notificaciones como leídas');
    }
  };

  const manejarAccion = async (accion, notificacion) => {
    try {
      switch (accion) {
        case 'ver_pago':
          navigate('/gestionar-pagos');
          break;
        case 'ver_gasto':
          // Navegar al gasto específico si tenemos el ID
          navigate('/gastos');
          break;
        case 'aceptar_invitacion':
          await notificacionesService.responderInvitacion(notificacion.referencia_id, 'aceptar');
          setMensaje('Invitación aceptada');
          cargarNotificaciones();
          break;
        case 'rechazar_invitacion':
          await notificacionesService.responderInvitacion(notificacion.referencia_id, 'rechazar');
          setMensaje('Invitación rechazada');
          cargarNotificaciones();
          break;
        default:
          console.log('Acción no reconocida:', accion);
      }
    } catch (error) {
      console.error('Error al ejecutar acción:', error);
      setError('Error al ejecutar la acción');
    }
  };

  const manejarCambioConfiguracion = (campo, valor) => {
    setConfiguracion(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const guardarConfiguracion = async () => {
    try {
      await notificacionesService.actualizarConfiguracion(configuracion);
      setMensaje('Configuración guardada exitosamente');
    } catch (error) {
      console.error('Error al guardar configuración:', error);
      setError('Error al guardar la configuración');
    }
  };

  const notificacionesFiltradas = notificaciones.filter(notif => {
    if (vistaActiva === 'todas') return true;
    if (vistaActiva === 'no_leidas') return !notif.leida;
    if (vistaActiva === 'leidas') return notif.leida;
    return notif.tipo === vistaActiva;
  });

  const contadorNoLeidas = notificaciones.filter(n => !n.leida).length;

  if (cargando) {
    return (
      <div>
        <div></div>
      </div>
    );
  }

  return (
    <div>
      <div>
        <div>
          <div>
            <div>
              <h1>Notificaciones</h1>
              <p>
                Centro de notificaciones y configuración {contadorNoLeidas > 0 && `(${contadorNoLeidas} sin leer)`}
              </p>
            </div>
            <div>
              {contadorNoLeidas > 0 && (
                <button
                  onClick={marcarTodasComoLeidas}
                >
                  Marcar todas como leídas
                </button>
              )}
              <button
                onClick={() => navigate('/dashboard')}
              >
                Volver al Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>

      <div>
        {/* Mensajes */}
        {error && (
          <div>
            <p>{error}</p>
            <button
              onClick={() => setError('')}
            >
              Cerrar
            </button>
          </div>
        )}
        
        {mensaje && (
          <div>
            <p>{mensaje}</p>
            <button
              onClick={() => setMensaje('')}
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Navegación de pestañas */}
        <div>
          <nav>
            {[
              { id: 'todas', label: 'Todas', count: notificaciones.length },
              { id: 'no_leidas', label: 'Sin leer', count: contadorNoLeidas },
              { id: 'leidas', label: 'Leídas', count: notificaciones.length - contadorNoLeidas },
              { id: 'pago_pendiente', label: 'Pagos', count: notificaciones.filter(n => n.tipo === 'pago_pendiente').length },
              { id: 'invitacion_grupo', label: 'Invitaciones', count: notificaciones.filter(n => n.tipo === 'invitacion_grupo').length },
              { id: 'configuracion', label: 'Configuración', count: null }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setVistaActiva(tab.id)}
              >
                {tab.label} {tab.count !== null && `(${tab.count})`}
              </button>
            ))}
          </nav>
        </div>

        {/* Contenido */}
        <div>
          {vistaActiva === 'configuracion' ? (
            <ConfiguracionNotificaciones
              configuracion={configuracion}
              onChange={manejarCambioConfiguracion}
              onGuardar={guardarConfiguracion}
            />
          ) : (
            <>
              {notificacionesFiltradas.length === 0 ? (
                <div>
                  <div><i className="fas fa-bell"></i></div>
                  <h3>
                    No hay notificaciones
                  </h3>
                  <p>
                    {vistaActiva === 'no_leidas' 
                      ? 'No tienes notificaciones sin leer'
                      : vistaActiva === 'leidas'
                      ? 'No tienes notificaciones leídas'
                      : 'No tienes notificaciones en esta categoría'
                    }
                  </p>
                </div>
              ) : (
                notificacionesFiltradas.map(notificacion => (
                  <TarjetaNotificacion
                    key={notificacion.id}
                    notificacion={notificacion}
                    onMarcarLeida={marcarComoLeida}
                    onAccion={manejarAccion}
                  />
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Notificaciones;