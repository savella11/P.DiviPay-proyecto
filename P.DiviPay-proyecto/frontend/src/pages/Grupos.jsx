import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { gruposService } from '../services/api';
import '../assets/Pages.css';

const Grupos = () => {
  const navigate = useNavigate();
  
  const [grupos, setGrupos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    cargarGrupos();
  }, []);

  const cargarGrupos = async () => {
    try {
      setCargando(true);
      const response = await gruposService.obtenerGrupos();
      setGrupos(response.data.grupos);
    } catch (error) {
      setError('Error al cargar grupos');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  };

  const manejarSalirGrupo = async (grupoId, nombreGrupo) => {
    if (!window.confirm(`¿Estás seguro de que quieres salir del grupo "${nombreGrupo}"?`)) {
      return;
    }

    try {
      await gruposService.salirGrupo(grupoId);
      setMensaje('Has salido del grupo exitosamente');
      cargarGrupos(); // Recargar lista
    } catch (error) {
      setError(error.response?.data?.error || 'Error al salir del grupo');
    }
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
        <p className="loading-text">Cargando grupos...</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__content">
          <h1 className="page-title">Mis Grupos <i className="fas fa-user-friends"></i></h1>
          <p className="page-subtitle">
            Gestiona todos tus grupos de gastos compartidos
          </p>
        </div>
        <div className="page-header__actions">
          <button
            onClick={() => navigate('/grupos/crear')}
            className="btn btn--primary"
          >
            <i className="fas fa-plus-circle"></i> Crear Grupo
          </button>
          <button
            onClick={() => navigate('/grupos/unirse')}
            className="btn btn--secondary"
          >
            <i className="fas fa-sign-in-alt"></i> Unirse a Grupo
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert--error">
          <div className="alert__icon"><i className="fas fa-exclamation-triangle"></i></div>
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
          <div className="alert__icon"><i className="fas fa-check-circle"></i></div>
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

      <div className="page-content">
        <div className="content-header">
          <h2 className="content-title">
            Tus Grupos ({grupos.length})
          </h2>
        </div>

        {grupos.length === 0 ? (
          <div className="empty-state empty-state--large">
            <div className="empty-state__icon"><i className="fas fa-users"></i></div>
            <h3 className="empty-state__title">No perteneces a ningún grupo</h3>
            <p className="empty-state__message">
              Crea tu primer grupo o únete a uno existente usando un código de invitación
            </p>
            <div className="empty-state__actions">
              <button
                onClick={() => navigate('/grupos/crear')}
                className="btn btn--primary"
              >
                <i className="fas fa-plus"></i> Crear Mi Primer Grupo
              </button>
              <button
                onClick={() => navigate('/grupos/unirse')}
                className="btn btn--secondary"
              >
                <i className="fas fa-link"></i> Unirse con Código
              </button>
            </div>
          </div>
        ) : (
          <div className="cards-grid">
            {grupos.map(grupo => (
              <div key={grupo.id} className="group-card">
                <div className="group-card__header">
                  <h3 className="group-card__title">{grupo.nombre}</h3>
                  {grupo.es_creador && (
                    <div className="group-card__badge badge--admin">
                      <i className="fas fa-crown"></i> Admin
                    </div>
                  )}
                </div>
                
                {grupo.descripcion && (
                  <p className="group-card__description">{grupo.descripcion}</p>
                )}
                
                <div className="group-card__stats">
                  <div className="stat-item">
                    <div className="stat-item__icon"><i className="fas fa-users"></i></div>
                    <div className="stat-item__content">
                      <div className="stat-item__value">{grupo.total_miembros}</div>
                      <div className="stat-item__label">Miembros</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-item__icon"><i className="fas fa-calendar-alt"></i></div>
                    <div className="stat-item__content">
                      <div className="stat-item__value">
                        {new Date(grupo.fecha_creacion).toLocaleDateString()}
                      </div>
                      <div className="stat-item__label">Creado</div>
                    </div>
                  </div>
                </div>

                <div className="group-card__actions">
                  <button
                    onClick={() => navigate(`/grupos/${grupo.id}`)}
                    className="btn btn--sm btn--primary"
                  >
                    <i className="fas fa-clipboard-list"></i> Ver Detalles
                  </button>
                  
                  <button
                    onClick={() => navigate(`/gastos/crear?grupo=${grupo.id}`)}
                    className="btn btn--sm btn--success"
                  >
                    <i className="fas fa-plus"></i> Agregar Gasto
                  </button>

                  {grupo.es_creador ? (
                    <>
                      <button
                        onClick={() => navigate(`/grupos/${grupo.id}/editar`)}
                        className="btn btn--sm btn--outline"
                      >
                        <i className="fas fa-edit"></i> Editar
                      </button>
                      <button
                        onClick={() => navigate(`/grupos/${grupo.id}/invitaciones`)}
                        className="btn btn--sm btn--outline"
                      >
                        <i className="fas fa-envelope"></i> Invitaciones
                      </button>
                    </>
                  ) : (
                    <button 
                      onClick={() => manejarSalirGrupo(grupo.id, grupo.nombre)}
                      className="btn btn--sm btn--danger"
                    >
                      <i className="fas fa-sign-out-alt"></i> Salir del Grupo
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Grupos;