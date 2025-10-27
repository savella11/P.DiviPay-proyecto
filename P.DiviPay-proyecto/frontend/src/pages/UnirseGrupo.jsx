import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { gruposService } from '../services/api';
import '../assets/Pages.css';

const UnirseGrupo = () => {
  const navigate = useNavigate();
  
  const [codigoInvitacion, setCodigoInvitacion] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    if (!codigoInvitacion.trim()) {
      setError('El código de invitación es requerido');
      setCargando(false);
      return;
    }

    try {
      const response = await gruposService.unirseGrupo(codigoInvitacion.trim().toUpperCase());
      
      // Redirigir al grupo
      navigate(`/grupos/${response.data.grupo.id}`, {
        state: { mensaje: response.data.mensaje }
      });
    } catch (error) {
      setError(error.response?.data?.error || 'Error al unirse al grupo');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-user-plus page-title-icon"></i>
            Unirse a un Grupo
          </h1>
          <p className="page-subtitle">
            Ingresa el código de invitación para unirte a un grupo existente
          </p>
        </div>
        <div className="page-actions">
          <Link to="/grupos" className="btn btn--secondary">
            <i className="fas fa-arrow-left"></i>
            Volver a Mis Grupos
          </Link>
        </div>
      </div>

      <div className="join-group-container">
        <div className="join-group-card">
          <div className="join-group-card__header">
            <div className="join-group-card__icon">
              <i className="fas fa-ticket-alt"></i>
            </div>
            <h2 className="join-group-card__title">Código de Invitación</h2>
            <p className="join-group-card__description">
              Ingresa el código que recibiste por correo electrónico
            </p>
          </div>

          <form onSubmit={manejarEnvio} className="join-group-form">
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-key"></i>
                Código de Invitación
              </label>
              <input
                type="text"
                className="form-input form-input--code"
                value={codigoInvitacion}
                onChange={(e) => setCodigoInvitacion(e.target.value.toUpperCase())}
                placeholder="Ej: ABC12345"
                maxLength="10"
                style={{ textTransform: 'uppercase' }}
                required
              />
              <small className="form-help">
                <i className="fas fa-info-circle"></i>
                El código tiene 8 caracteres y lo recibiste por correo electrónico
              </small>
            </div>

            {error && (
              <div className="alert alert--error">
                <div className="alert__icon">
                  <i className="fas fa-exclamation-triangle"></i>
                </div>
                <div className="alert__content">
                  <div className="alert__message">{error}</div>
                </div>
              </div>
            )}

            <div className="form-actions">
              <button 
                type="submit" 
                className={`btn btn--primary ${cargando ? 'btn--loading' : ''}`}
                disabled={cargando}
              >
                {cargando ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Uniéndose al grupo...
                  </>
                ) : (
                  <>
                    <i className="fas fa-user-plus"></i>
                    Unirse al Grupo
                  </>
                )}
              </button>
              
              <button 
                type="button" 
                className="btn btn--secondary"
                onClick={() => navigate('/grupos')}
              >
                <i className="fas fa-times"></i>
                Cancelar
              </button>
            </div>
          </form>
        </div>

        <div className="join-group-info">
          <div className="info-card info-card--help">
            <div className="info-card__header">
              <div className="info-card__icon">
                <i className="fas fa-question-circle"></i>
              </div>
              <h3 className="info-card__title">¿No tienes un código de invitación?</h3>
            </div>
            <div className="info-card__content">
              <ul className="info-list">
                <li className="info-list__item">
                  <i className="fas fa-paper-plane"></i>
                  Solicita al administrador del grupo que te envíe una invitación
                </li>
                <li className="info-list__item">
                  <i className="fas fa-envelope"></i>
                  Verifica tu correo electrónico, incluye la carpeta de spam
                </li>
                <li className="info-list__item">
                  <i className="fas fa-clock"></i>
                  Asegúrate de que la invitación no haya expirado (válida por 7 días)
                </li>
                <li className="info-list__item">
                  <i className="fas fa-plus-circle"></i>
                  O puedes <Link to="/grupos/crear" className="link">crear tu propio grupo</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="info-card info-card--steps">
            <div className="info-card__header">
              <div className="info-card__icon">
                <i className="fas fa-list-ol"></i>
              </div>
              <h3 className="info-card__title">¿Cómo funciona?</h3>
            </div>
            <div className="info-card__content">
              <div className="steps-list">
                <div className="step">
                  <div className="step__number">1</div>
                  <div className="step__content">
                    <i className="fas fa-envelope-open"></i>
                    Recibes una invitación por correo electrónico
                  </div>
                </div>
                <div className="step">
                  <div className="step__number">2</div>
                  <div className="step__content">
                    <i className="fas fa-keyboard"></i>
                    Ingresas el código de 8 caracteres en este formulario
                  </div>
                </div>
                <div className="step">
                  <div className="step__number">3</div>
                  <div className="step__content">
                    <i className="fas fa-users"></i>
                    Te unes automáticamente al grupo
                  </div>
                </div>
                <div className="step">
                  <div className="step__number">4</div>
                  <div className="step__content">
                    <i className="fas fa-receipt"></i>
                    Puedes empezar a participar en los gastos del grupo
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnirseGrupo;