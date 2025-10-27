import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gruposService } from '../services/api';

const EditarGrupo = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  
  const [grupo, setGrupo] = useState(null);
  const [datosFormulario, setDatosFormulario] = useState({
    nombre: '',
    descripcion: ''
  });
  
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [hayCambios, setHayCambios] = useState(false);

  const cargarGrupo = useCallback(async () => {
    try {
      setCargando(true);
      const response = await gruposService.obtenerGrupo(id);
      const grupoData = response.data.grupo;
      
      setGrupo(grupoData);
      setDatosFormulario({
        nombre: grupoData.nombre,
        descripcion: grupoData.descripcion || ''
      });
      
      // Verificar que el usuario sea el creador
      if (grupoData.creador_id !== usuario.id) {
        setError('No tienes permisos para editar este grupo');
        return;
      }
      
    } catch (error) {
      setError('Error al cargar información del grupo');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  }, [id, usuario.id]);

  useEffect(() => {
    cargarGrupo();
  }, [cargarGrupo]);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setDatosFormulario(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Detectar cambios
    if (grupo) {
      const cambiosDetectados = value !== grupo[name];
      setHayCambios(cambiosDetectados || (name === 'nombre' ? datosFormulario.descripcion !== (grupo.descripcion || '') : datosFormulario.nombre !== grupo.nombre));
    }
    
    // Limpiar errores cuando el usuario empiece a escribir
    if (error && name === 'nombre' && value.trim()) {
      setError('');
    }
  };

  const manejarActualizar = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);

    if (!datosFormulario.nombre.trim()) {
      setError('El nombre del grupo es requerido');
      setGuardando(false);
      return;
    }

    try {
      await gruposService.actualizarGrupo(id, datosFormulario);
      setMensaje('Grupo actualizado exitosamente');
      setHayCambios(false);
      
      // Actualizar los datos locales
      setGrupo(prev => ({
        ...prev,
        nombre: datosFormulario.nombre,
        descripcion: datosFormulario.descripcion
      }));
      
    } catch (error) {
      setError(error.response?.data?.error || 'Error al actualizar grupo');
    } finally {
      setGuardando(false);
    }
  };

  const manejarEliminar = async () => {
    try {
      await gruposService.eliminarGrupo(id);
      navigate('/grupos', {
        state: { mensaje: 'Grupo eliminado exitosamente' }
      });
    } catch (error) {
      setError(error.response?.data?.error || 'Error al eliminar grupo');
      setMostrarConfirmacion(false);
    }
  };

  if (cargando) {
    return (
      <div className="page-container">
        <div className="loading-container">
          <div className="loading-spinner">
            <i className="fas fa-spinner fa-spin"></i>
          </div>
          <p>Cargando información del grupo...</p>
        </div>
      </div>
    );
  }

  if (!grupo) {
    return (
      <div className="page-container">
        <div className="error-container">
          <div className="error-icon">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <h3 className="error-title">Grupo no encontrado</h3>
          <p className="error-message">El grupo que buscas no existe o no tienes permisos para acceder a él.</p>
          <div className="error-actions">
            <Link to="/grupos" className="btn btn--primary">
              <i className="fas fa-arrow-left"></i>
              Volver a Grupos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-user-edit"></i>
            Editar Grupo
          </h1>
          <p className="page-subtitle">
            Modifica la información básica del grupo
          </p>
        </div>
        <div className="page-actions">
          <Link to={`/grupos/${id}`} className="btn btn--outline btn--secondary">
            <i className="fas fa-arrow-left"></i>
            Volver al Grupo
          </Link>
          <Link to="/grupos" className="btn btn--outline btn--primary">
            <i className="fas fa-user-friends"></i>
            Mis Grupos
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert--error">
          <i className="fas fa-exclamation-circle alert__icon"></i>
          <div className="alert__content">
            <div className="alert__message">{error}</div>
          </div>
        </div>
      )}

      {mensaje && (
        <div className="alert alert--success">
          <i className="fas fa-check-circle alert__icon"></i>
          <div className="alert__content">
            <div className="alert__message">{mensaje}</div>
          </div>
        </div>
      )}

      {/* Información del grupo */}
      <div className="group-overview fade-in">
        <div className="group-overview__card hoverable">
          <div className="group-overview__header">
            <div className="group-overview__icon">
              <i className="fas fa-info-circle"></i>
            </div>
            <div className="group-overview__title">
              <h3>Detalles del Grupo</h3>
              <p>Información actual del grupo</p>
            </div>
          </div>
          <div className="group-overview__content">
            <div className="group-overview__stats">
              <div className="overview-stat clickable" style={{animationDelay: '0.1s'}}>
                <div className="overview-stat__icon">
                  <i className="fas fa-users"></i>
                </div>
                <div className="overview-stat__info">
                  <span className="overview-stat__value">{grupo.miembros?.length || 0}</span>
                  <span className="overview-stat__label">Miembros</span>
                </div>
              </div>
              <div className="overview-stat clickable" style={{animationDelay: '0.2s'}}>
                <div className="overview-stat__icon">
                  <i className="fas fa-receipt"></i>
                </div>
                <div className="overview-stat__info">
                  <span className="overview-stat__value">{grupo.gastos_count || 0}</span>
                  <span className="overview-stat__label">Gastos</span>
                </div>
              </div>
              <div className="overview-stat clickable" style={{animationDelay: '0.3s'}}>
                <div className="overview-stat__icon">
                  <i className="fas fa-calendar-alt"></i>
                </div>
                <div className="overview-stat__info">
                  <span className="overview-stat__value">
                    {new Date(grupo.fecha_creacion).toLocaleDateString('es-ES')}
                  </span>
                  <span className="overview-stat__label">Creado</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={manejarActualizar} className="form-container fade-in" style={{animationDelay: '0.4s'}}>
        <div className="profile-form-card hoverable">
          <div className="profile-form-card__header profile-form-card__header--enhanced">
            <div className="profile-form-card__icon profile-form-card__icon--gradient">
              <i className="fas fa-user-friends"></i>
            </div>
            <div className="profile-form-card__title">
              <h3>Información del Grupo</h3>
              <p>Modifica la información básica del grupo <strong>"{grupo.nombre}"</strong></p>
            </div>
            <div className="profile-form-card__badge">
              {hayCambios ? (
                <span className="badge badge--warning">
                  <i className="fas fa-edit"></i>
                  Modificado
                </span>
              ) : (
                <span className="badge badge--success">
                  <i className="fas fa-check"></i>
                  Actualizado
                </span>
              )}
            </div>
          </div>
          
          <div className="profile-form-card__body profile-form-card__body--enhanced">
            <div className="form-grid form-grid--enhanced">
              <div className="form-group form-group--highlighted">
                <label className="form-label form-label--enhanced">
                  <i className="fas fa-tag"></i>
                  Nombre del Grupo *
                </label>
                <div className="form-input-wrapper">
                  <input
                    type="text"
                    name="nombre"
                    className="form-input form-input--primary clickable"
                    value={datosFormulario.nombre}
                    onChange={manejarCambio}
                    placeholder="Ingresa el nombre del grupo..."
                    required
                  />
                </div>
                <div className="form-help">
                  <i className="fas fa-info-circle"></i>
                  El nombre será visible para todos los miembros del grupo
                </div>
              </div>

              <div className="form-group form-group--full">
                <label className="form-label form-label--enhanced">
                  <i className="fas fa-align-left"></i>
                  Descripción (Opcional)
                </label>
                <div className="form-textarea-wrapper">
                  <textarea
                    name="descripcion"
                    className="form-textarea form-textarea--enhanced clickable"
                    value={datosFormulario.descripcion}
                    onChange={manejarCambio}
                    placeholder="Describe el propósito del grupo, actividades, reglas o cualquier información relevante..."
                    rows="4"
                  />
                </div>
                <div className="form-help">
                  <i className="fas fa-lightbulb"></i>
                  Una buena descripción ayuda a los miembros a entender el propósito del grupo
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions form-actions--enhanced">
          <div className="form-progress">
            <div className="form-progress__bar">
              <div 
                className="form-progress__fill" 
                style={{width: hayCambios ? '100%' : '0%'}}
              ></div>
            </div>
            <div className="form-progress__text">
              {hayCambios ? 'Formulario modificado - Listo para guardar' : 'Formulario actualizado'}
            </div>
          </div>
          
          <div className="form-buttons">
            <button 
              type="submit" 
              disabled={guardando || !hayCambios}
              className={`btn btn--lg btn--enhanced ${hayCambios ? 'btn--gradient' : 'btn--outline btn--secondary'}`}
            >
              {guardando ? (
                <div className="spinner"></div>
              ) : (
                <i className={`fas ${hayCambios ? 'fa-save' : 'fa-check'}`}></i>
              )}
              {guardando ? 'Guardando cambios...' : hayCambios ? 'Guardar Cambios' : 'Sin Cambios'}
            </button>
            
            <button 
              type="button" 
              onClick={() => navigate(`/grupos/${id}`)}
              className="btn btn--outline btn--secondary btn--lg btn--enhanced clickable"
            >
              <i className="fas fa-arrow-left"></i>
              Volver al Grupo
            </button>
          </div>
        </div>
      </form>

      {/* Sección peligrosa */}
      <div className="danger-zone">
        <div className="danger-zone__header">
          <div className="danger-zone__icon">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <div className="danger-zone__title">
            <h3>Zona Peligrosa</h3>
            <p>Las siguientes acciones son irreversibles. Úsalas con precaución.</p>
          </div>
        </div>
        
        <div className="danger-zone__content">
          <div className="danger-zone__warning">
            <h4>
              <i className="fas fa-exclamation-triangle"></i>
              Consecuencias de eliminar este grupo:
            </h4>
            <ul>
              <li>Se eliminarán todos los gastos asociados</li>
              <li>Se perderá el historial de pagos</li>
              <li>Los miembros perderán acceso a la información</li>
              <li>Esta acción no se puede deshacer</li>
            </ul>
          </div>
          
          <div className="danger-zone__requirements">
            <p><strong>Requisitos para eliminar:</strong></p>
            <ul>
              <li>No debe haber gastos pendientes de pago</li>
              <li>Solo el creador del grupo puede eliminarlo</li>
            </ul>
          </div>
          
          <button 
            onClick={() => setMostrarConfirmacion(true)}
            className="btn btn--danger"
            disabled={grupo.gastos_pendientes > 0}
          >
            <i className="fas fa-trash-alt"></i>
            {grupo.gastos_pendientes > 0 ? 'No se puede eliminar (gastos pendientes)' : 'Eliminar Grupo'}
          </button>
        </div>
        
        {mostrarConfirmacion && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal__header">
                <h3 className="modal__title">
                  <i className="fas fa-exclamation-triangle"></i>
                  Confirmar Eliminación
                </h3>
              </div>
              <div className="modal__body">
                <p><strong>¿Eliminar grupo "{grupo.nombre}"?</strong></p>
                <p>Esta acción no se puede deshacer. Se eliminarán todos los gastos y datos asociados.</p>
                <p><strong>Nota:</strong> Solo se puede eliminar si no hay gastos pendientes de pago.</p>
              </div>
              <div className="modal__footer">
                <button 
                  onClick={manejarEliminar}
                  className="btn btn--danger"
                >
                  <i className="fas fa-trash-alt"></i>
                  Sí, Eliminar
                </button>
                <button 
                  onClick={() => setMostrarConfirmacion(false)}
                  className="btn btn--outline btn--secondary"
                >
                  <i className="fas fa-times"></i>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditarGrupo;