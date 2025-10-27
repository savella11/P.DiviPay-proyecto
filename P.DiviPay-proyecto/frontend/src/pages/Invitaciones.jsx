import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { gruposService } from '../services/api';

const Invitaciones = () => {
  const { id: grupoId } = useParams(); // Si se accede desde /grupos/:id/invitaciones
  const [invitaciones, setInvitaciones] = useState({
    enviadas: [],
    recibidas: []
  });
  const [grupo, setGrupo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [tabActiva, setTabActiva] = useState('recibidas');

  const cargarGrupo = useCallback(async () => {
    try {
      const response = await gruposService.obtenerGrupo(grupoId);
      setGrupo(response.data);
    } catch {
      setError('Error al cargar información del grupo');
    }
  }, [grupoId]);

  const cargarInvitaciones = useCallback(async () => {
    try {
      setCargando(true);
      if (grupoId) {
        // Cargar invitaciones específicas del grupo
        const response = await gruposService.obtenerInvitacionesGrupo(grupoId);
        setInvitaciones({
          enviadas: response.data.invitaciones || [],
          recibidas: []
        });
        setTabActiva('enviadas');
      } else {
        // Cargar todas las invitaciones del usuario
        const response = await gruposService.obtenerMisInvitaciones();
        setInvitaciones(response.data);
      }
    } catch (error) {
      setError('Error al cargar invitaciones');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  }, [grupoId]);

  useEffect(() => {
    cargarInvitaciones();
    if (grupoId) {
      cargarGrupo();
    }
  }, [grupoId, cargarInvitaciones, cargarGrupo]);

  const aceptarInvitacion = async (codigoInvitacion) => {
    try {
      const response = await gruposService.unirseGrupo(codigoInvitacion);
      setMensaje(response.data.mensaje);
      cargarInvitaciones(); // Actualizar lista
    } catch (error) {
      setError(error.response?.data?.error || 'Error al aceptar invitación');
    }
  };

  const cancelarInvitacion = async (grupoId, invitacionId) => {
    if (!window.confirm('¿Cancelar esta invitación?')) return;

    try {
      await gruposService.cancelarInvitacion(grupoId, invitacionId);
      setMensaje('Invitación cancelada exitosamente');
      cargarInvitaciones();
    } catch (error) {
      setError(error.response?.data?.error || 'Error al cancelar invitación');
    }
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const obtenerEstadoInvitacion = (invitacion) => {
    if (invitacion.utilizada) return 'Utilizada';
    
    const fechaExpiracion = new Date(invitacion.fecha_expiracion);
    const ahora = new Date();
    
    if (fechaExpiracion < ahora) return 'Expirada';
    return 'Pendiente';
  };

  const getEstadoColor = (estado) => {
    switch (estado) {
      case 'Pendiente': return '#f39c12';
      case 'Utilizada': return '#27ae60';
      case 'Expirada': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Cargando invitaciones...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-envelope"></i>
            {grupoId ? `Invitaciones del Grupo ${grupo?.nombre || ''}` : 'Mis Invitaciones'}
          </h1>
          <p className="page-subtitle">
            {grupoId 
              ? 'Gestiona las invitaciones enviadas para este grupo'
              : 'Administra las invitaciones enviadas y recibidas'
            }
          </p>
        </div>
        <div className="page-actions">
          {grupoId ? (
            <>
              <Link to={`/grupos/${grupoId}`} className="btn btn--outline btn--secondary">
                <i className="fas fa-arrow-left"></i>
                Volver al Grupo
              </Link>
              <Link to="/grupos" className="btn btn--outline btn--primary">
                <i className="fas fa-users"></i>
                Mis Grupos
              </Link>
            </>
          ) : (
            <>
              <Link to="/dashboard" className="btn btn--outline btn--secondary">
                <i className="fas fa-tachometer-alt"></i>
                Dashboard
              </Link>
              <Link to="/grupos" className="btn btn--outline btn--primary">
                <i className="fas fa-users"></i>
                Mis Grupos
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert--error">
            <div className="alert__icon">
              <i className="fas fa-exclamation-circle"></i>
            </div>
            <div className="alert__content">
              <p className="alert__message">{error}</p>
            </div>
            <button
              onClick={() => setError('')}
              className="alert__close"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        )}

        {mensaje && (
          <div className="alert alert--success">
            <div className="alert__icon">
              <i className="fas fa-check-circle"></i>
            </div>
            <div className="alert__content">
              <p className="alert__message">{mensaje}</p>
            </div>
            <button
              onClick={() => setMensaje('')}
              className="alert__close"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        )}

        {/* Navegación por pestañas */}
        <div className="invitation-tabs">
          {!grupoId && (
            <button
              onClick={() => setTabActiva('recibidas')}
              className={`invitation-tab ${tabActiva === 'recibidas' ? 'invitation-tab--active' : ''}`}
            >
              <i className="fas fa-inbox"></i>
              <span className="invitation-tab__text">Recibidas</span>
              <span className="invitation-tab__count">{invitaciones.recibidas.length}</span>
            </button>
          )}
          <button
            onClick={() => setTabActiva('enviadas')}
            className={`invitation-tab ${tabActiva === 'enviadas' ? 'invitation-tab--active' : ''}`}
          >
            <i className="fas fa-paper-plane"></i>
            <span className="invitation-tab__text">Enviadas</span>
            <span className="invitation-tab__count">{invitaciones.enviadas.length}</span>
          </button>
        </div>

        {/* Contenido de las pestañas */}
        <div className="invitation-content">
          {!grupoId && tabActiva === 'recibidas' && (
            <div>
              {invitaciones.recibidas.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-inbox empty-state__icon"></i>
                  <h3 className="empty-state__title">Sin invitaciones pendientes</h3>
                  <p className="empty-state__text">No tienes invitaciones de grupos pendientes por responder</p>
                </div>
              ) : (
                <div className="invitation-grid">
                  {invitaciones.recibidas.map((invitacion) => {
                    const estado = obtenerEstadoInvitacion(invitacion);
                    return (
                      <div key={invitacion.id} className="invitation-card invitation-card--received">
                        <div className="invitation-card__header">
                          <div className="invitation-card__group">
                            <i className="fas fa-users invitation-card__icon"></i>
                            <h3 className="invitation-card__title">{invitacion.grupo_nombre}</h3>
                          </div>
                          <span className={`invitation-card__status invitation-card__status--${estado.toLowerCase()}`}>
                            <i className={`fas ${estado === 'Pendiente' ? 'fa-clock' : estado === 'Utilizada' ? 'fa-check' : 'fa-times'}`}></i>
                            {estado}
                          </span>
                        </div>

                        <div className="invitation-card__content">
                          <div className="invitation-card__info">
                            <div className="invitation-card__detail">
                              <i className="fas fa-user-plus"></i>
                              <span>Invitado por: <strong>{invitacion.invitado_por_nombre}</strong></span>
                            </div>
                            <div className="invitation-card__detail">
                              <i className="fas fa-calendar-alt"></i>
                              <span>Fecha: {formatearFecha(invitacion.fecha_creacion)}</span>
                            </div>
                            <div className="invitation-card__detail">
                              <i className="fas fa-hourglass-end"></i>
                              <span>Expira: {formatearFecha(invitacion.fecha_expiracion)}</span>
                            </div>
                          </div>
                        </div>

                        {estado === 'Pendiente' && (
                          <div className="invitation-card__actions">
                            <button 
                              onClick={() => aceptarInvitacion(invitacion.codigo)}
                              className="btn btn--success invitation-card__btn"
                            >
                              <i className="fas fa-check"></i>
                              <span>Aceptar Invitación</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tabActiva === 'enviadas' && (
            <div>
              {invitaciones.enviadas.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-paper-plane empty-state__icon"></i>
                  <h3 className="empty-state__title">Sin invitaciones enviadas</h3>
                  <p className="empty-state__text">Invita a personas a tus grupos desde la página del grupo</p>
                </div>
              ) : (
                <div className="invitation-grid">
                  {invitaciones.enviadas.map((invitacion) => {
                    const estado = obtenerEstadoInvitacion(invitacion);
                    return (
                      <div key={invitacion.id} className="invitation-card invitation-card--sent">
                        <div className="invitation-card__header">
                          <div className="invitation-card__group">
                            <i className="fas fa-users invitation-card__icon"></i>
                            <h3 className="invitation-card__title">{invitacion.grupo_nombre}</h3>
                          </div>
                          <span className={`invitation-card__status invitation-card__status--${estado.toLowerCase()}`}>
                            <i className={`fas ${estado === 'Pendiente' ? 'fa-clock' : estado === 'Utilizada' ? 'fa-check' : 'fa-times'}`}></i>
                            {estado}
                          </span>
                        </div>

                        <div className="invitation-card__content">
                          <div className="invitation-card__info">
                            <div className="invitation-card__detail">
                              <i className="fas fa-envelope"></i>
                              <span>Enviada a: <strong>{invitacion.correo_invitado}</strong></span>
                            </div>
                            <div className="invitation-card__detail">
                              <i className="fas fa-calendar-alt"></i>
                              <span>Fecha: {formatearFecha(invitacion.fecha_creacion)}</span>
                            </div>
                            <div className="invitation-card__detail">
                              <i className="fas fa-hourglass-end"></i>
                              <span>Expira: {formatearFecha(invitacion.fecha_expiracion)}</span>
                            </div>
                            <div className="invitation-card__detail invitation-card__code">
                              <i className="fas fa-key"></i>
                              <span>Código: <code className="invitation-code">{invitacion.codigo}</code></span>
                            </div>
                          </div>
                        </div>

                        {estado === 'Pendiente' && (
                          <div className="invitation-card__actions">
                            <button
                              onClick={() => cancelarInvitacion(invitacion.grupo_id, invitacion.id)}
                              className="btn btn--danger invitation-card__btn"
                            >
                              <i className="fas fa-trash"></i>
                              <span>Cancelar</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Invitaciones;