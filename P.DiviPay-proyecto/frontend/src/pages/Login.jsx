import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import '../assets/Auth.css';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { iniciarSesion, estaAutenticado } = useAuth();
  const [mostrarContraseña, setMostrarContraseña] = useState(false);
  
  const [datosFormulario, setDatosFormulario] = useState({
    correo: '',
    contraseña: ''
  });
  
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    // Si ya está autenticado, redirigir
    if (estaAutenticado()) {
      navigate('/dashboard');
    }

    // Mostrar mensaje si viene de verificación
    if (location.state?.mensaje) {
      setMensaje(location.state.mensaje);
    }
  }, [estaAutenticado, navigate, location.state]);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setDatosFormulario(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);

    try {
      const response = await authService.login(datosFormulario.correo, datosFormulario.contraseña);
      
      // Guardar datos de autenticación
      iniciarSesion(response.data.usuario, response.data.token);
      
      // Redirigir según el rol del usuario
      if (response.data.usuario.rol === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      const errorData = error.response?.data;
      
      if (errorData?.requiere_verificacion) {
        // Usuario no verificado, redirigir a verificación
        navigate('/verificar-codigo', {
          state: {
            usuarioId: errorData.usuario_id,
            correo: datosFormulario.correo
          }
        });
      } else {
        setError(errorData?.error || 'Error al iniciar sesión');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <div className="auth-logo">
            <img src="/Logo.png" alt="DiviPay Logo" className="auth-logo-img" />
          </div>
          <h1 className="auth-title">Bienvenido a DiviPay</h1>
          <p className="auth-subtitle">Gestiona tus gastos compartidos de forma sencilla</p>
        </div>

        {mensaje && (
          <div className="auth-alert auth-alert--success">
            {mensaje}
          </div>
        )}

        {error && (
          <div className="auth-alert auth-alert--error">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={manejarEnvio}>
          <div className="auth-form-group">
            <label className="auth-form-label">Correo Electrónico</label>
            <input
              type="email"
              name="correo"
              value={datosFormulario.correo}
              onChange={manejarCambio}
              className="auth-form-input"
              placeholder="tu@email.com"
              required
            />
          </div>

          <div className="auth-form-group">
            <label className="auth-form-label">Contraseña</label>
            <div className="auth-password-container">
              <input
                type={mostrarContraseña ? "text" : "password"}
                name="contraseña"
                value={datosFormulario.contraseña}
                onChange={manejarCambio}
                className="auth-form-input"
                placeholder="Tu contraseña"
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setMostrarContraseña(!mostrarContraseña)}
              >
                <i className={mostrarContraseña ? "fas fa-eye-slash" : "fas fa-eye"}></i>
              </button>
            </div>
          </div>

          <button type="submit" className="auth-submit-btn" disabled={cargando}>
            {cargando ? (
              <div className="auth-loading">
                <div className="auth-spinner"></div>
                Iniciando sesión...
              </div>
            ) : (
              'Iniciar Sesión'
            )}
          </button>
        </form>

        <div className="auth-link">
          <span className="auth-link-text">
            ¿No tienes cuenta?{' '}
            <Link to="/registro" className="auth-link-anchor">
              Regístrate aquí
            </Link>
          </span>
        </div>  
      </div>
    </div>
  );
};

export default Login;