import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { gruposService } from '../services/api';

const CrearGrupo = () => {
  const navigate = useNavigate();
  
  const [datosFormulario, setDatosFormulario] = useState({
    nombre: '',
    descripcion: ''
  });
  
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setDatosFormulario(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    
    // Limpiar errores previos
    setError('');
    
    console.log('Enviando datos del grupo:', datosFormulario);

    if (!datosFormulario.nombre.trim()) {
      setError('El nombre del grupo es requerido');
      return;
    }

    setCargando(true);

    try {
      console.log('Llamando a gruposService.crearGrupo...');
      
      // Timeout de seguridad para evitar que el botón se quede bloqueado
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout: La operación tardó demasiado')), 30000)
      );
      
      const response = await Promise.race([
        gruposService.crearGrupo(datosFormulario),
        timeoutPromise
      ]);
      
      console.log('Respuesta del servidor:', response);
      
      if (response.data && response.data.grupo) {
        console.log('Grupo creado exitosamente:', response.data.grupo);
        // Redirigir al grupo creado
        navigate(`/grupos/${response.data.grupo.id}`, {
          state: { mensaje: 'Grupo creado exitosamente' }
        });
      } else {
        console.error('Respuesta inesperada del servidor:', response);
        setError('Error inesperado al crear el grupo');
        setCargando(false);
      }
    } catch (error) {
      console.error('Error al crear grupo:', error);
      console.error('Respuesta del error:', error.response);
      
      if (error.message === 'Timeout: La operación tardó demasiado') {
        setError('La operación tardó demasiado tiempo. Por favor, intenta nuevamente.');
      } else if (error.response) {
        // Error del servidor
        setError(error.response.data?.error || `Error del servidor: ${error.response.status}`);
      } else if (error.request) {
        // Error de red
        setError('Error de conexión. Verifica tu conexión a internet y que el servidor esté funcionando.');
      } else {
        // Otro tipo de error
        setError('Error inesperado al crear el grupo');
      }
      setCargando(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-user-friends"></i>
            Crear Nuevo Grupo
          </h1>
          <p className="page-subtitle">Crea un grupo para gestionar gastos compartidos con otras personas</p>
        </div>
        <div className="page-actions">
          <Link to="/grupos" className="btn btn--secondary">
            <i className="fas fa-arrow-left"></i>
            Volver a Mis Grupos
          </Link>
        </div>
      </div>

      <div className="create-group-container">
        <div className="create-group-form-section">
          <div className="form-card">
            <div className="form-card__header">
              <h2 className="form-card__title">
                <i className="fas fa-info-circle"></i>
                Información del Grupo
              </h2>
            </div>

            <form onSubmit={manejarEnvio} className="form-card__body">
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-tag"></i>
                  Nombre del Grupo *
                </label>
                <input
                  type="text"
                  name="nombre"
                  value={datosFormulario.nombre}
                  onChange={manejarCambio}
                  className="form-input"
                  placeholder="Ej: Viaje a Cartagena, Casa compartida, etc."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-align-left"></i>
                  Descripción (Opcional)
                </label>
                <textarea
                  name="descripcion"
                  value={datosFormulario.descripcion}
                  onChange={manejarCambio}
                  className="form-textarea"
                  placeholder="Describe el propósito del grupo..."
                  rows="4"
                />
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

              <div className="form-actions">
                <button 
                  type="submit" 
                  disabled={cargando}
                  className={`btn btn--primary ${cargando ? 'btn--loading' : ''}`}
                >
                  {cargando ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i>
                      Creando grupo...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-plus-circle"></i>
                      Crear Grupo
                    </>
                  )}
                </button>
                
                {cargando && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setCargando(false);
                      setError('');
                    }}
                    className="btn btn--warning"
                  >
                    <i className="fas fa-stop-circle"></i>
                    Cancelar Operación
                  </button>
                )}
                
                <button 
                  type="button" 
                  onClick={() => navigate('/grupos')}
                  className="btn btn--secondary"
                  disabled={cargando}
                >
                  <i className="fas fa-times-circle"></i>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="create-group-info-section">
          <div className="info-card">
            <div className="info-card__header">
              <h3 className="info-card__title">
                <i className="fas fa-info-circle"></i>
                ¿Qué puedes hacer después de crear el grupo?
              </h3>
            </div>
            <div className="info-card__body">
              <ul className="feature-list">
                <li className="feature-list__item">
                  <i className="fas fa-envelope icon--primary"></i>
                  <span>Invitar personas por correo electrónico</span>
                </li>
                <li className="feature-list__item">
                  <i className="fas fa-receipt icon--success"></i>
                  <span>Registrar gastos compartidos</span>
                </li>
                <li className="feature-list__item">
                  <i className="fas fa-percentage icon--warning"></i>
                  <span>Dividir gastos con porcentajes personalizados</span>
                </li>
                <li className="feature-list__item">
                  <i className="fas fa-chart-line icon--info"></i>
                  <span>Realizar un seguimiento de pagos</span>
                </li>
                <li className="feature-list__item">
                  <i className="fas fa-balance-scale icon--muted"></i>
                  <span>Ver resúmenes de saldos</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CrearGrupo;