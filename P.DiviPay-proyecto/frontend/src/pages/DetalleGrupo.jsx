import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gruposService, gastosService } from '../services/api';

const DetalleGrupo = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  
  const [grupo, setGrupo] = useState(null);
  const [miembros, setMiembros] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [invitaciones, setInvitaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [correoInvitacion, setCorreoInvitacion] = useState('');
  const [mostrarFormInvitacion, setMostrarFormInvitacion] = useState(false);

  const cargarDatosGrupo = useCallback(async () => {
    try {
      setCargando(true);
      
      // Cargar datos del grupo
      const [grupoRes, miembrosRes, gastosRes, invitacionesRes] = await Promise.all([
        gruposService.obtenerGrupo(id),
        gruposService.obtenerMiembros(id),
        gastosService.obtenerGastosGrupo(id),
        gruposService.obtenerInvitaciones(id)
      ]);

      setGrupo(grupoRes.data.grupo);
      setMiembros(miembrosRes.data.miembros);
      setGastos(gastosRes.data.gastos);
      setInvitaciones(invitacionesRes.data.invitaciones);
      
    } catch (error) {
      setError('Error al cargar datos del grupo');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargarDatosGrupo();
  }, [cargarDatosGrupo]);

  const manejarInvitarUsuario = async (e) => {
    e.preventDefault();
    if (!correoInvitacion.trim()) return;

    try {
      await gruposService.invitarUsuario(id, correoInvitacion);
      setMensaje('Invitación enviada correctamente');
      setCorreoInvitacion('');
      setMostrarFormInvitacion(false);
      cargarDatosGrupo(); // Recargar invitaciones
    } catch (error) {
      setError(error.response?.data?.error || 'Error al enviar invitación');
    }
  };

  const manejarEliminarMiembro = async (usuarioId, nombreUsuario) => {
    if (!window.confirm(`¿Estás seguro de eliminar a ${nombreUsuario} del grupo?`)) {
      return;
    }

    try {
      await gruposService.eliminarMiembro(id, usuarioId);
      setMensaje('Miembro eliminado del grupo');
      cargarDatosGrupo();
    } catch (error) {
      setError(error.response?.data?.error || 'Error al eliminar miembro');
    }
  };

  // Función para formatear moneda
  const formatearMoneda = (valor) => {
    const numero = parseFloat(valor) || 0;
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numero);
  };

  const calcularTotalGastos = () => {
    return gastos.reduce((total, gasto) => total + parseFloat(gasto.monto), 0);
  };

  const calcularDeudaUsuario = () => {
    let deudaTotal = 0;
    gastos.forEach(gasto => {
      const participacion = gasto.participantes?.find(p => p.usuario_id === usuario.id);
      if (participacion && !participacion.pagado) {
        deudaTotal += parseFloat(participacion.monto_asignado);
      }
    });
    return deudaTotal;
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
        <p className="loading-text">Cargando detalles del grupo...</p>
      </div>
    );
  }

  if (!grupo) {
    return (
      <div className="error-container">
        <div className="error-icon">
          <i className="fas fa-exclamation-triangle"></i>
        </div>
        <h2 className="error-title">Grupo no encontrado</h2>
        <p className="error-message">El grupo que buscas no existe o no tienes permisos para verlo.</p>
        <div className="error-actions">
          <Link to="/grupos" className="btn btn--primary">
            <i className="fas fa-arrow-left"></i>
            Volver a Mis Grupos
          </Link>
        </div>
      </div>
    );
  }

  const esCreador = grupo.creador_id === usuario.id;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-users"></i>
            {grupo.nombre}
          </h1>
          <p className="page-subtitle">
            Grupo creado por {grupo.creador_nombre} • {miembros.length} miembros • {gastos.length} gastos
          </p>
        </div>
        <div className="page-actions">
          <Link to="/grupos" className="btn btn--secondary">
            <i className="fas fa-arrow-left"></i>
            Volver a Mis Grupos
          </Link>
          {esCreador && (
            <Link to={`/grupos/${id}/editar`} className="btn btn--primary">
              <i className="fas fa-edit"></i>
              Editar Grupo
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert--error">
          <div className="alert__icon">
            <i className="fas fa-exclamation-circle"></i>
          </div>
          <div className="alert__content">
            <p className="alert__message">{error}</p>
          </div>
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
        </div>
      )}

      <div className="grupo-detalle-container">
        {/* Información del grupo */}
        <div className="grupo-info-section">
          <div className="info-summary-card">
            <div className="info-summary-card__header">
              <h2 className="info-summary-card__title">
                <i className="fas fa-info-circle"></i>
                Resumen del Grupo
              </h2>
            </div>
            <div className="info-summary-card__body">
              <div className="summary-stats">
                <div className="summary-stat">
                  <div className="summary-stat__icon">
                    <i className="fas fa-dollar-sign"></i>
                  </div>
                  <div className="summary-stat__content">
                    <span className="summary-stat__value">{formatearMoneda(calcularTotalGastos())}</span>
                    <span className="summary-stat__label">Total gastos</span>
                  </div>
                </div>
                <div className="summary-stat">
                  <div className="summary-stat__icon summary-stat__icon--warning">
                    <i className="fas fa-exclamation-triangle"></i>
                  </div>
                  <div className="summary-stat__content">
                    <span className="summary-stat__value">{formatearMoneda(calcularDeudaUsuario())}</span>
                    <span className="summary-stat__label">Tu deuda pendiente</span>
                  </div>
                </div>
              </div>
              
              <div className="info-details">
                <div className="info-detail">
                  <i className="fas fa-align-left"></i>
                  <span className="info-detail__label">Descripción:</span>
                  <span className="info-detail__value">{grupo.descripcion || 'Sin descripción'}</span>
                </div>
                <div className="info-detail">
                  <i className="fas fa-calendar-alt"></i>
                  <span className="info-detail__label">Fecha de creación:</span>
                  <span className="info-detail__value">{new Date(grupo.fecha_creacion).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Miembros del grupo */}
        <div className="miembros-section">
          <div className="section-card">
            <div className="section-card__header">
              <h2 className="section-card__title">
                <i className="fas fa-users"></i>
                Miembros ({miembros.length})
              </h2>
              {esCreador && (
                <button 
                  onClick={() => setMostrarFormInvitacion(!mostrarFormInvitacion)}
                  className="btn btn--primary btn--sm"
                >
                  <i className="fas fa-user-plus"></i>
                  Invitar Usuario
                </button>
              )}
            </div>

            {mostrarFormInvitacion && (
              <div className="invitation-form">
                <form onSubmit={manejarInvitarUsuario} className="invitation-form__content">
                  <div className="form-group">
                    <input
                      type="email"
                      value={correoInvitacion}
                      onChange={(e) => setCorreoInvitacion(e.target.value)}
                      className="form-input"
                      placeholder="Correo del usuario a invitar"
                      required
                    />
                  </div>
                  <div className="form-actions form-actions--inline">
                    <button type="submit" className="btn btn--success btn--sm">
                      <i className="fas fa-paper-plane"></i>
                      Enviar
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setMostrarFormInvitacion(false)}
                      className="btn btn--secondary btn--sm"
                    >
                      <i className="fas fa-times"></i>
                      Cancelar
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="miembros-grid">
              {miembros.map(miembro => (
                <div key={miembro.id} className="miembro-card">
                  <div className="miembro-card__avatar">
                    <i className="fas fa-user"></i>
                  </div>
                  <div className="miembro-card__info">
                    <h3 className="miembro-card__name">
                      {miembro.primer_nombre} {miembro.primer_apellido}
                    </h3>
                    <p className="miembro-card__email">{miembro.correo}</p>
                    <div className="miembro-card__role">
                      {miembro.es_creador ? (
                        <span className="badge badge--admin">
                          <i className="fas fa-crown"></i>
                          Creador
                        </span>
                      ) : (
                        <span className="badge badge--user">
                          <i className="fas fa-user"></i>
                          Miembro
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {esCreador && !miembro.es_creador && (
                    <div className="miembro-card__actions">
                      <button 
                        onClick={() => manejarEliminarMiembro(miembro.id, `${miembro.primer_nombre} ${miembro.primer_apellido}`)}
                        className="btn btn--danger btn--sm"
                        title="Eliminar miembro"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Invitaciones pendientes */}
        {esCreador && invitaciones.length > 0 && (
          <div className="invitaciones-section">
            <div className="section-card">
              <div className="section-card__header">
                <h2 className="section-card__title">
                  <i className="fas fa-clock"></i>
                  Invitaciones Pendientes ({invitaciones.length})
                </h2>
              </div>
              <div className="invitaciones-list">
                {invitaciones.map(invitacion => (
                  <div key={invitacion.id} className="invitacion-card">
                    <div className="invitacion-card__icon">
                      <i className="fas fa-envelope"></i>
                    </div>
                    <div className="invitacion-card__content">
                      <div className="invitacion-card__info">
                        <p className="invitacion-card__email">
                          <i className="fas fa-at"></i>
                          {invitacion.correo}
                        </p>
                        <p className="invitacion-card__code">
                          <i className="fas fa-key"></i>
                          Código: <code>{invitacion.codigo}</code>
                        </p>
                      </div>
                      <div className="invitacion-card__dates">
                        <p className="invitacion-card__date">
                          <i className="fas fa-paper-plane"></i>
                          Enviada: {new Date(invitacion.fecha_creacion).toLocaleString()}
                        </p>
                        <p className="invitacion-card__date invitacion-card__date--expire">
                          <i className="fas fa-clock"></i>
                          Expira: {new Date(invitacion.fecha_expiracion).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Gastos del grupo */}
        <div className="gastos-section">
          <div className="section-card">
            <div className="section-card__header">
              <h2 className="section-card__title">
                <i className="fas fa-receipt"></i>
                Gastos del Grupo ({gastos.length})
              </h2>
              <button 
                onClick={() => navigate(`/gastos/crear?grupo=${id}`)}
                className="btn btn--primary btn--sm"
              >
                <i className="fas fa-plus"></i>
                Agregar Gasto
              </button>
            </div>

            {gastos.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__icon">
                  <i className="fas fa-receipt"></i>
                </div>
                <h3 className="empty-state__title">No hay gastos registrados</h3>
                <p className="empty-state__message">
                  Comienza agregando el primer gasto de este grupo
                </p>
                <div className="empty-state__actions">
                  <button 
                    onClick={() => navigate(`/gastos/crear?grupo=${id}`)}
                    className="btn btn--primary"
                  >
                    <i className="fas fa-plus"></i>
                    Agregar Primer Gasto
                  </button>
                </div>
              </div>
            ) : (
              <div className="gastos-list">
                {gastos.map(gasto => (
                  <div key={gasto.id} className="gasto-card">
                    <div className="gasto-card__main">
                      <div className="gasto-card__header">
                        <h3 className="gasto-card__title">{gasto.descripcion}</h3>
                        <div className="gasto-card__amount">{formatearMoneda(gasto.monto)}</div>
                      </div>
                      
                      <div className="gasto-card__meta">
                        <div className="gasto-meta-item">
                          <i className="fas fa-user"></i>
                          <span>Pagado por {gasto.pagado_por_nombre}</span>
                        </div>
                        <div className="gasto-meta-item">
                          <i className="fas fa-tag"></i>
                          <span>{gasto.categoria}</span>
                        </div>
                        <div className="gasto-meta-item">
                          <i className="fas fa-calendar"></i>
                          <span>{new Date(gasto.fecha_gasto).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="gasto-card__actions">
                      <Link 
                        to={`/gastos/${gasto.id}`}
                        className="btn btn--info btn--sm"
                      >
                        <i className="fas fa-eye"></i>
                      </Link>
                      {gasto.pagado_por_id === usuario.id && (
                        <Link 
                          to={`/gastos/${gasto.id}/editar`}
                          className="btn btn--warning btn--sm"
                        >
                          <i className="fas fa-edit"></i>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetalleGrupo;