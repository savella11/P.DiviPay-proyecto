import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usuariosService, gruposService } from '../services/api';

const Perfil = () => {
  const { iniciarSesion } = useAuth();
  
  const [datosPerfil, setDatosPerfil] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    email: ''
  });
  const [datosPassword, setDatosPassword] = useState({
    password_actual: '',
    nuevo_password: '',
    confirmar_password: ''
  });
  const [pestanaActiva, setPestanaActiva] = useState('info');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    cargarDatosPerfil();
  }, []);

  const cargarDatosPerfil = async () => {
    try {
      setCargando(true);
      console.log('Cargando datos del perfil...');
      const response = await usuariosService.obtenerPerfil();
      console.log('Respuesta del servidor:', response.data);
      
      const usuario = response.data.usuario;
      
      // Mapear los campos del backend a los del frontend
      const datosFormateados = {
        nombre: usuario.primer_nombre || '',
        apellido: usuario.primer_apellido || '',
        email: usuario.correo || '',
        telefono: usuario.telefono || ''
      };
      
      console.log('Datos formateados:', datosFormateados);
      setDatosPerfil(datosFormateados);
    } catch (error) {
      setError('Error al cargar datos del perfil');
      console.error('Error al cargar perfil:', error);
    } finally {
      setCargando(false);
    }
  };

  const manejarCambioPerfil = (campo, valor) => {
    setDatosPerfil(prev => ({ ...prev, [campo]: valor }));
  };

  const manejarCambioPassword = (campo, valor) => {
    setDatosPassword(prev => ({ ...prev, [campo]: valor }));
  };

  const manejarActualizarPerfil = async (e) => {
    e.preventDefault();
    
    if (!datosPerfil.nombre || !datosPerfil.apellido || !datosPerfil.email) {
      setError('Nombre, apellido y email son campos obligatorios');
      return;
    }

    // Limpiar mensajes previos
    setError('');
    setMensaje('');

    try {
      setGuardando(true);
      const response = await usuariosService.actualizarPerfil(datosPerfil);
      
      // Actualizar el contexto de autenticación si es necesario
      if (response.data && response.data.usuario) {
        iniciarSesion(response.data.usuario, localStorage.getItem('token'));
      }
      
      setMensaje('Perfil actualizado exitosamente');
      setError('');
      
      // Recargar los datos del perfil para reflejar los cambios
      setTimeout(() => {
        cargarDatosPerfil();
      }, 500);
      
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      setError(error.response?.data?.error || 'Error al actualizar perfil');
    } finally {
      setGuardando(false);
    }
  };

  const manejarCambiarPassword = async (e) => {
    e.preventDefault();

    // Limpiar mensajes previos
    setError('');
    setMensaje('');

    if (!datosPassword.password_actual || !datosPassword.nuevo_password) {
      setError('Debes proporcionar la contraseña actual y la nueva contraseña');
      return;
    }

    if (datosPassword.nuevo_password !== datosPassword.confirmar_password) {
      setError('Las contraseñas nuevas no coinciden');
      return;
    }

    if (datosPassword.nuevo_password.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      setGuardando(true);
      console.log('Cambiando contraseña...');
      
      const response = await usuariosService.cambiarPassword({
        password_actual: datosPassword.password_actual,
        nuevo_password: datosPassword.nuevo_password
      });
      
      console.log('Contraseña cambiada exitosamente:', response);
      
      setMensaje('Contraseña cambiada exitosamente');
      setDatosPassword({ password_actual: '', nuevo_password: '', confirmar_password: '' });
      setError('');
    } catch (error) {
      console.error('Error al cambiar contraseña:', error);
      setError(error.response?.data?.error || 'Error al cambiar contraseña');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Cargando perfil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-perfil">
      {/* Header modernizado con gradiente */}
      <div className="perfil-hero">
        <div className="perfil-hero__background">
          <div className="perfil-hero__pattern"></div>
        </div>
        <div className="perfil-hero__content">
          <div className="perfil-hero__avatar">
            <div className="perfil-avatar">
              <i className="fas fa-user-circle"></i>
              <div className="perfil-avatar__status"></div>
            </div>
          </div>
          <div className="perfil-hero__info">
            <h1 className="perfil-hero__title">
              {datosPerfil.nombre} {datosPerfil.apellido}
            </h1>
            <p className="perfil-hero__subtitle">{datosPerfil.email}</p>
            <div className="perfil-hero__badges">
              <span className="perfil-badge">
                <i className="fas fa-shield-check"></i>
                Cuenta Verificada
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="perfil-container">
        {/* Alertas modernizadas */}
        {error && (
          <div className="modern-alert modern-alert--error">
            <div className="modern-alert__icon">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <div className="modern-alert__content">
              <h4 className="modern-alert__title">Error</h4>
              <p className="modern-alert__message">{error}</p>
            </div>
            <button onClick={() => setError('')} className="modern-alert__close">
              <i className="fas fa-times"></i>
            </button>
          </div>
        )}

        {mensaje && (
          <div className="modern-alert modern-alert--success">
            <div className="modern-alert__icon">
              <i className="fas fa-check-circle"></i>
            </div>
            <div className="modern-alert__content">
              <h4 className="modern-alert__title">Éxito</h4>
              <p className="modern-alert__message">{mensaje}</p>
            </div>
            <button onClick={() => setMensaje('')} className="modern-alert__close">
              <i className="fas fa-times"></i>
            </button>
          </div>
        )}

        {/* Navegación por pestañas modernizada */}
        <div className="modern-tabs">
          <div className="modern-tabs__container">
            <button
              onClick={() => setPestanaActiva('info')}
              className={`modern-tab ${pestanaActiva === 'info' ? 'modern-tab--active' : ''}`}
            >
              <div className="modern-tab__icon">
                <i className="fas fa-user-circle"></i>
              </div>
              <div className="modern-tab__content">
                <span className="modern-tab__title">Información</span>
                <span className="modern-tab__subtitle">Ver datos</span>
              </div>
            </button>
            <button
              onClick={() => setPestanaActiva('actualizar')}
              className={`modern-tab ${pestanaActiva === 'actualizar' ? 'modern-tab--active' : ''}`}
            >
              <div className="modern-tab__icon">
                <i className="fas fa-user-edit"></i>
              </div>
              <div className="modern-tab__content">
                <span className="modern-tab__title">Actualizar</span>
                <span className="modern-tab__subtitle">Editar perfil</span>
              </div>
            </button>
            <button
              onClick={() => setPestanaActiva('password')}
              className={`modern-tab ${pestanaActiva === 'password' ? 'modern-tab--active' : ''}`}
            >
              <div className="modern-tab__icon">
                <i className="fas fa-shield-alt"></i>
              </div>
              <div className="modern-tab__content">
                <span className="modern-tab__title">Seguridad</span>
                <span className="modern-tab__subtitle">Cambiar clave</span>
              </div>
            </button>
          </div>
        </div>

        {/* Contenido de las pestañas modernizado */}
        {pestanaActiva === 'info' && (
          <div className="profile-content">
            <div className="info-cards-grid info-cards-grid--simplified">
              {/* Información Personal */}
              <div className="profile-card">
                <div className="profile-card__header">
                  <div className="profile-card__icon">
                    <i className="fas fa-id-card"></i>
                  </div>
                  <div className="profile-card__title">
                    <h3>Información Personal</h3>
                    <p>Datos básicos de tu cuenta</p>
                  </div>
                </div>
                <div className="profile-card__content">
                  <div className="info-row">
                    <div className="info-item">
                      <i className="fas fa-id-badge info-item__icon"></i>
                      <div className="info-item__content">
                        <span className="info-item__label">Nombre completo</span>
                        <span className="info-item__value">
                          {datosPerfil.nombre} {datosPerfil.apellido}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="info-row">
                    <div className="info-item">
                      <i className="fas fa-envelope info-item__icon"></i>
                      <div className="info-item__content">
                        <span className="info-item__label">Correo electrónico</span>
                        <span className="info-item__value info-item__value--email">
                          {datosPerfil.email}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Información de Contacto */}
              <div className="profile-card">
                <div className="profile-card__header">
                  <div className="profile-card__icon">
                    <i className="fas fa-address-book"></i>
                  </div>
                  <div className="profile-card__title">
                    <h3>Información de Contacto</h3>
                    <p>Datos de contacto disponibles</p>
                  </div>
                </div>
                <div className="profile-card__content">
                  {datosPerfil.telefono ? (
                    <div className="info-row">
                      <div className="info-item">
                        <i className="fas fa-phone info-item__icon"></i>
                        <div className="info-item__content">
                          <span className="info-item__label">Teléfono</span>
                          <span className="info-item__value">{datosPerfil.telefono}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="info-row">
                      <div className="info-item info-item--empty">
                        <i className="fas fa-phone info-item__icon"></i>
                        <div className="info-item__content">
                          <span className="info-item__label">Teléfono</span>
                          <span className="info-item__value info-item__value--empty">No especificado</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {pestanaActiva === 'actualizar' && (
          <div className="profile-content">
            <div className="profile-form-card">
              <div className="profile-form-card__header">
                <div className="profile-form-card__icon">
                  <i className="fas fa-user-edit"></i>
                </div>
                <div className="profile-form-card__title">
                  <h3>Actualizar Información Personal</h3>
                  <p>Modifica tus datos personales y mantén tu perfil actualizado</p>
                </div>
              </div>

              <form onSubmit={manejarActualizarPerfil} className="profile-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-id-badge"></i>
                      Nombre *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={datosPerfil.nombre}
                      onChange={(e) => manejarCambioPerfil('nombre', e.target.value)}
                      required
                      placeholder="Ingresa tu nombre"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-user-tag"></i>
                      Apellido *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={datosPerfil.apellido}
                      onChange={(e) => manejarCambioPerfil('apellido', e.target.value)}
                      required
                      placeholder="Ingresa tu apellido"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-envelope"></i>
                      Correo electrónico *
                    </label>
                    <input
                      type="email"
                      className="form-input"
                      value={datosPerfil.email}
                      onChange={(e) => manejarCambioPerfil('email', e.target.value)}
                      required
                      placeholder="correo@ejemplo.com"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-phone"></i>
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      className="form-input"
                      value={datosPerfil.telefono || ''}
                      onChange={(e) => manejarCambioPerfil('telefono', e.target.value)}
                      placeholder="+57 300 123 4567"
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" disabled={guardando} className="btn btn--primary btn--large">
                    <i className={`fas ${guardando ? 'fa-spinner fa-spin' : 'fa-save'}`}></i>
                    {guardando ? 'Guardando...' : 'Actualizar Perfil'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {pestanaActiva === 'password' && (
          <div className="profile-content">
            <div className="profile-form-card">
              <div className="profile-form-card__header">
                <div className="profile-form-card__icon">
                  <i className="fas fa-shield-alt"></i>
                </div>
                <div className="profile-form-card__title">
                  <h3>Cambiar Contraseña</h3>
                  <p>Actualiza tu contraseña para mantener tu cuenta segura</p>
                </div>
              </div>

              <form onSubmit={manejarCambiarPassword} className="profile-form">
                <div className="form-grid form-grid--single">
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-lock"></i>
                    Contraseña actual *
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    value={datosPassword.password_actual}
                    onChange={(e) => manejarCambioPassword('password_actual', e.target.value)}
                    required
                    placeholder="Ingresa tu contraseña actual"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-key"></i>
                    Nueva contraseña *
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    value={datosPassword.nuevo_password}
                    onChange={(e) => manejarCambioPassword('nuevo_password', e.target.value)}
                    required
                    minLength="6"
                    placeholder="Mínimo 6 caracteres"
                  />
                  <small className="form-help">Mínimo 6 caracteres</small>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-check"></i>
                    Confirmar nueva contraseña *
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    value={datosPassword.confirmar_password}
                    onChange={(e) => manejarCambioPassword('confirmar_password', e.target.value)}
                    required
                    placeholder="Confirma tu nueva contraseña"
                  />
                </div>

                </div>

                <div className="password-requirements">
                  <h4> Requisitos de la contraseña:</h4>
                  <ul>
                    <li>Mínimo 6 caracteres</li>
                    <li>Se recomienda usar letras y números</li>
                    <li>Evita usar información personal</li>
                  </ul>
                </div>

                <div className="form-actions">
                  <button type="submit" disabled={guardando} className="btn btn--primary btn--large">
                    <i className={`fas ${guardando ? 'fa-spinner fa-spin' : 'fa-key'}`}></i>
                    {guardando ? 'Cambiando...' : 'Cambiar Contraseña'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Perfil;