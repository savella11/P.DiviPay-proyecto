import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { authService } from '../services/api';
import '../assets/Auth.css';
import '../assets/Pages.css';

const VerificarCodigo = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);
  const [usuarioId, setUsuarioId] = useState(null);
  const [correo, setCorreo] = useState('');

  useEffect(() => {
    // Obtener datos del estado de navegación
    if (location.state?.usuarioId) {
      setUsuarioId(location.state.usuarioId);
      setCorreo(location.state.correo || '');
    } else {
      // Si no hay usuario ID, redirigir al registro
      navigate('/registro');
    }
  }, [location.state, navigate]);

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);

    if (!codigo || codigo.length !== 6) {
      setError('El código debe tener 6 dígitos');
      setCargando(false);
      return;
    }

    try {
      await authService.verificarCodigo(usuarioId, codigo);
      setMensaje('Código verificado exitosamente. Redirigiendo al login...');
      
      setTimeout(() => {
        navigate('/login', { 
          state: { 
            mensaje: 'Cuenta verificada exitosamente. Puedes iniciar sesión ahora.' 
          } 
        });
      }, 2000);
    } catch (error) {
      setError(error.response?.data?.error || 'Error al verificar código');
    } finally {
      setCargando(false);
    }
  };

  const reenviarCodigo = async () => {
    setError('');
    setMensaje('');
    setCargando(true);

    try {
      await authService.reenviarCodigo(usuarioId);
      setMensaje('Código reenviado exitosamente. Revisa tu correo.');
    } catch (error) {
      setError(error.response?.data?.error || 'Error al reenviar código');
    } finally {
      setCargando(false);
    }
  };

  if (!usuarioId) {
    return (
      <div className="verify-page">
        <div className="verify-card">
          <div className="verify-header">
            <h1 className="verify-title">Verificación de Código</h1>
          </div>
          <div className="error-container">
            <div className="error-icon">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <p className="error-message">No se encontró información de usuario. Por favor, regístrate nuevamente.</p>
            <div className="error-actions">
              <Link to="/registro" className="btn btn--primary">
                <i className="fas fa-user-plus"></i>
                Ir al Registro
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="verify-page">
      <div className="verify-card">
        <div className="verify-header">
          <div className="verify-icon">
            <i className="fas fa-shield-check"></i>
          </div>
          <h1 className="verify-title">Verificación de Código</h1>
          <p className="verify-subtitle">DiviPay</p>
        </div>
        
        <div className="verify-info">
          <div className="verify-info-card">
            <div className="verify-info-icon">
              <i className="fas fa-envelope"></i>
            </div>
            <div className="verify-info-content">
              <p className="verify-info-text">
                Hemos enviado un código de verificación de 6 dígitos al correo:
              </p>
              <strong className="verify-info-email">{correo}</strong>
            </div>
          </div>
        </div>

        <form onSubmit={manejarEnvio} className="verify-form">
          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-key"></i>
              Código de Verificación
            </label>
            <input
              className="form-input form-input--code"
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              maxLength="6"
              required
            />
            <small className="form-help">
              <i className="fas fa-info-circle"></i>
              Ingresa el código de 6 dígitos que recibiste por correo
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

          {mensaje && (
            <div className="alert alert--success">
              <div className="alert__icon">
                <i className="fas fa-check-circle"></i>
              </div>
              <div className="alert__content">
                <div className="alert__message">{mensaje}</div>
              </div>
            </div>
          )}

          <button 
            type="submit" 
            className={`btn btn--primary btn--full ${cargando ? 'btn--loading' : ''}`}
            disabled={cargando}
          >
            {cargando ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                Verificando...
              </>
            ) : (
              <>
                <i className="fas fa-check"></i>
                Verificar Código
              </>
            )}
          </button>
        </form>

        <div className="verify-actions">
          <div className="verify-resend-section">
            <p className="verify-resend-text">¿No recibiste el código?</p>
            <button 
              type="button"
              className={`btn btn--secondary ${cargando ? 'btn--loading' : ''}`}
              onClick={reenviarCodigo} 
              disabled={cargando}
            >
              {cargando ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  Reenviando...
                </>
              ) : (
                <>
                  <i className="fas fa-paper-plane"></i>
                  Reenviar Código
                </>
              )}
            </button>
          </div>
        </div>

        <div className="verify-footer">
          <Link to="/login" className="verify-link">
            <i className="fas fa-arrow-left"></i>
            Volver al Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default VerificarCodigo;