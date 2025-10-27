import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';
import '../assets/Auth.css';

const Registro = () => {
  const navigate = useNavigate();
  const [mostrarContraseña, setMostrarContraseña] = useState(false);
  const [mostrarConfirmarContraseña, setMostrarConfirmarContraseña] = useState(false);
  const [datosFormulario, setDatosFormulario] = useState({
    primer_nombre: '',
    segundo_nombre: '',
    primer_apellido: '',
    segundo_apellido: '',
    tipo_documento: 'CC',
    numero_documento: '',
    correo: '',
    telefono: '',
    contraseña: '',
    confirmar_contraseña: '',
    rol: 'usuario'
  });

  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const tiposDocumento = [
    { valor: 'CC', etiqueta: 'Cédula de Ciudadanía' },
    { valor: 'CE', etiqueta: 'Cédula de Extranjería' },
    { valor: 'Pasaporte', etiqueta: 'Pasaporte' },
    { valor: 'PEP', etiqueta: 'Permiso Especial de Permanencia' }
  ];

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
    setCargando(true);

    // Validaciones básicas
    if (datosFormulario.contraseña !== datosFormulario.confirmar_contraseña) {
      setError('Las contraseñas no coinciden');
      setCargando(false);
      return;
    }

    if (datosFormulario.contraseña.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      setCargando(false);
      return;
    }

    if (datosFormulario.telefono.length !== 10) {
      setError('El teléfono debe tener 10 dígitos');
      setCargando(false);
      return;
    }

    try {
      const { confirmar_contraseña: _, ...datosEnvio } = datosFormulario;
      const response = await authService.registro(datosEnvio);
      
      // Redirigir a verificación con el ID del usuario
      navigate('/verificar-codigo', { 
        state: { 
          usuarioId: response.data.usuario_id,
          correo: datosFormulario.correo 
        } 
      });
    } catch (error) {
      setError(error.response?.data?.error || 'Error al registrar usuario');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container" style={{ maxWidth: '600px' }}>
        <div className="auth-header">
          <div className="auth-logo">
            <img src="/Logo.png" alt="DiviPay Logo" className="auth-logo-img" />
          </div>
          <h1 className="auth-title">Únete a DiviPay</h1>
          <p className="auth-subtitle">Crea tu cuenta y comienza a gestionar gastos compartidos</p>
        </div>

        {error && (
          <div className="auth-alert auth-alert--error">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={manejarEnvio}>
          {/* Información Personal */}
          <div style={{ marginBottom: 'var(--spacing-xl)' }}>
            <h3 style={{ color: 'white', marginBottom: 'var(--spacing-lg)', fontSize: 'var(--font-size-lg)' }}><i className="fas fa-user"></i> Información Personal</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
              <div className="auth-form-group">
                <label className="auth-form-label">Primer Nombre *</label>
                <input
                  type="text"
                  name="primer_nombre"
                  value={datosFormulario.primer_nombre}
                  onChange={manejarCambio}
                  className="auth-form-input"
                  placeholder="Juan"
                  required
                />
              </div>

              <div className="auth-form-group">
                <label className="auth-form-label">Segundo Nombre</label>
                <input
                  type="text"
                  name="segundo_nombre"
                  value={datosFormulario.segundo_nombre}
                  onChange={manejarCambio}
                  className="auth-form-input"
                  placeholder="Carlos"
                />
              </div>

              <div className="auth-form-group">
                <label className="auth-form-label">Primer Apellido *</label>
                <input
                  type="text"
                  name="primer_apellido"
                  value={datosFormulario.primer_apellido}
                  onChange={manejarCambio}
                  className="auth-form-input"
                  placeholder="Pérez"
                  required
                />
              </div>

              <div className="auth-form-group">
                <label className="auth-form-label">Segundo Apellido</label>
                <input
                  type="text"
                  name="segundo_apellido"
                  value={datosFormulario.segundo_apellido}
                  onChange={manejarCambio}
                  className="auth-form-input"
                  placeholder="García"
                />
              </div>
            </div>
          </div>

          {/* Documento de Identidad */}
          <div style={{ marginBottom: 'var(--spacing-xl)' }}>
            <h3 style={{ color: 'white', marginBottom: 'var(--spacing-lg)', fontSize: 'var(--font-size-lg)' }}><i className="fas fa-id-card"></i> Documento de Identidad</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
              <div className="auth-form-group">
                <label className="auth-form-label">Tipo de Documento *</label>
                <select
                  name="tipo_documento"
                  value={datosFormulario.tipo_documento}
                  onChange={manejarCambio}
                  className="auth-form-input"
                  required
                >
                  {tiposDocumento.map(tipo => (
                    <option key={tipo.valor} value={tipo.valor} style={{ color: 'black' }}>
                      {tipo.etiqueta}
                    </option>
                  ))}
                </select>
              </div>

              <div className="auth-form-group">
                <label className="auth-form-label">Número de Documento *</label>
                <input
                  type="text"
                  name="numero_documento"
                  value={datosFormulario.numero_documento}
                  onChange={manejarCambio}
                  className="auth-form-input"
                  placeholder="12345678"
                  required
                />
              </div>
            </div>
          </div>

          {/* Información de Contacto */}
          <div style={{ marginBottom: 'var(--spacing-xl)' }}>
            <h3 style={{ color: 'white', marginBottom: 'var(--spacing-lg)', fontSize: 'var(--font-size-lg)' }}><i className="fas fa-phone"></i> Información de Contacto</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
              <div className="auth-form-group">
                <label className="auth-form-label">Correo Electrónico *</label>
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
                <label className="auth-form-label">Teléfono (10 dígitos) *</label>
                <input
                  type="tel"
                  name="telefono"
                  value={datosFormulario.telefono}
                  onChange={manejarCambio}
                  className="auth-form-input"
                  placeholder="3001234567"
                  pattern="[0-9]{10}"
                  required
                />
              </div>
            </div>
          </div>

          {/* Credenciales */}
          <div style={{ marginBottom: 'var(--spacing-xl)' }}>
            <h3 style={{ color: 'white', marginBottom: 'var(--spacing-lg)', fontSize: 'var(--font-size-lg)' }}><i className="fas fa-lock"></i> Credenciales</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
              <div className="auth-form-group">
                <label className="auth-form-label">Contraseña *</label>
                <div className="auth-password-container">
                  <input
                    type={mostrarContraseña ? "text" : "password"}
                    name="contraseña"
                    value={datosFormulario.contraseña}
                    onChange={manejarCambio}
                    className="auth-form-input"
                    placeholder="Mínimo 6 caracteres"
                    minLength="6"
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

              <div className="auth-form-group">
                <label className="auth-form-label">Confirmar Contraseña *</label>
                <div className="auth-password-container">
                  <input
                    type={mostrarConfirmarContraseña ? "text" : "password"}
                    name="confirmar_contraseña"
                    value={datosFormulario.confirmar_contraseña}
                    onChange={manejarCambio}
                    className="auth-form-input"
                    placeholder="Repite tu contraseña"
                    minLength="6"
                    required
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setMostrarConfirmarContraseña(!mostrarConfirmarContraseña)}
                  >
                    <i className={mostrarConfirmarContraseña ? "fas fa-eye-slash" : "fas fa-eye"}></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="auth-submit-btn" disabled={cargando}>
            {cargando ? (
              <div className="auth-loading">
                <div className="auth-spinner"></div>
                Registrando...
              </div>
            ) : (
              'Crear Cuenta'
            )}
          </button>
        </form>

        <div className="auth-link">
          <span className="auth-link-text">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="auth-link-anchor">
              Inicia sesión aquí
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
};

export default Registro;