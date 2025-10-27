import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../assets/Colores.css';
import './Navbar.css';

const Navbar = () => {
  const { estaAutenticado, usuario, cerrarSesion, esAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);

  // Cerrar dropdowns cuando se hace clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.navbar__user') && menuUsuarioAbierto) {
        setMenuUsuarioAbierto(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuUsuarioAbierto]);

  const manejarCerrarSesion = () => {
    cerrarSesion();
    navigate('/login');
  };

  const enlacesNavegacion = [
    { ruta: '/dashboard', nombre: 'Dashboard', icono: <i className="fas fa-home"></i>, descripcion: 'Panel principal' },
        { ruta: '/grupos', nombre: 'Grupos', icono: <i className="fas fa-users"></i>, descripcion: 'Mis grupos' },
    { ruta: '/gastos', nombre: 'Gastos', icono: <i className="fas fa-money-bill-wave"></i>, descripcion: 'Gastos compartidos' },
    { ruta: '/pagos', nombre: 'Pagos', icono: <i className="fas fa-credit-card"></i>, descripcion: 'Mis pagos' },
    { ruta: '/reportes', nombre: 'Reportes', icono: <i className="fas fa-chart-bar"></i>, descripcion: 'Estadísticas' },
  ];

  const enlacesUsuario = [
    { ruta: '/perfil', nombre: 'Mi Perfil', icono: <i className="fas fa-user"></i>, descripcion: 'Configuración personal' },
        { ruta: '/invitaciones', nombre: 'Invitaciones', icono: <i className="fas fa-envelope"></i>, descripcion: 'Invitaciones pendientes' },
    ...(esAdmin() ? [{ ruta: '/admin/dashboard', nombre: 'Admin Panel', icono: <i className="fas fa-cog"></i>, descripcion: 'Panel de administración' }] : []),
  ];

  // No mostrar navbar en páginas de autenticación
  const paginasPublicas = ['/login', '/registro', '/verificar-codigo'];
  if (paginasPublicas.includes(location.pathname)) {
    return null;
  }

  if (!estaAutenticado) {
    return null;
  }

  return (
    <nav className="navbar">
      <div className="navbar__container">
        <div className="navbar__content">
          {/* Logo y marca */}
          <div className="navbar__brand">
            <Link to="/dashboard" className="navbar__logo">
              <div className="navbar__logo-icon">
                <img src="/Logo.png" alt="DiviPay Logo" className="navbar__logo-img" />
              </div>
              <div className="navbar__logo-text">
                <span className="navbar__logo-name">DiviPay</span>
                <span className="navbar__logo-tagline">Gastos compartidos</span>
              </div>
            </Link>
          </div>

          {/* Enlaces de navegación - Desktop */}
          <div className="navbar__nav navbar__nav--desktop">
            {enlacesNavegacion.map((enlace) => (
              <Link
                key={enlace.ruta}
                to={enlace.ruta}
                className={`navbar__link ${
                  location.pathname === enlace.ruta ? 'navbar__link--active' : ''
                }`}
                title={enlace.descripcion}
              >
                <span className="navbar__link-icon">{enlace.icono}</span>
                <span className="navbar__link-text">{enlace.nombre}</span>
              </Link>
            ))}
          </div>

          {/* Sección derecha */}
          <div className="navbar__actions">
            {/* Buscador rápido */}
            <div className="navbar__search">
              <button className="navbar__search-btn" title="Búsqueda rápida">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="m21 21-4.35-4.35"></path>
                </svg>
              </button>
            </div>



            {/* Menú de usuario */}
            <div className="navbar__user">
              <button
                className="navbar__user-btn"
                onClick={() => setMenuUsuarioAbierto(!menuUsuarioAbierto)}
                title="Menú de usuario"
              >
                <div className="navbar__user-info">
                  <span className="navbar__user-name">
                    {usuario?.primer_nombre} {usuario?.primer_apellido}
                  </span>
                  <span className="navbar__user-role">
                    {esAdmin() ? 'Administrador' : 'Usuario'}
                  </span>
                </div>
                <svg className="navbar__user-chevron" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>

              {/* Dropdown de usuario */}
              {menuUsuarioAbierto && (
                <div className="navbar__dropdown">
                  <div className="navbar__dropdown-header">
                    <div className="navbar__dropdown-info">
                      <div className="navbar__dropdown-name">
                        {usuario?.primer_nombre} {usuario?.primer_apellido}
                      </div>
                      <div className="navbar__dropdown-email">{usuario?.correo}</div>
                      <div className="navbar__dropdown-role">
                        {esAdmin() ? 'Administrador' : 'Usuario'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="navbar__dropdown-divider"></div>
                  
                  <div className="navbar__dropdown-menu">
                    {enlacesUsuario.map((enlace) => (
                      <Link
                        key={enlace.ruta}
                        to={enlace.ruta}
                        className="navbar__dropdown-link"
                        onClick={() => setMenuUsuarioAbierto(false)}
                        title={enlace.descripcion}
                      >
                        <span className="navbar__dropdown-icon">{enlace.icono}</span>
                        <div className="navbar__dropdown-content">
                          <span className="navbar__dropdown-text">{enlace.nombre}</span>
                          <span className="navbar__dropdown-desc">{enlace.descripcion}</span>
                        </div>
                      </Link>
                    ))}
                    
                    <div className="navbar__dropdown-divider"></div>
                    
                    <button
                      className="navbar__dropdown-link navbar__dropdown-link--logout"
                      onClick={manejarCerrarSesion}
                    >
                      <span className="navbar__dropdown-icon"><i className="fas fa-sign-out-alt"></i></span>
                      <div className="navbar__dropdown-content">
                        <span className="navbar__dropdown-text">Cerrar Sesión</span>
                        <span className="navbar__dropdown-desc">Salir de la aplicación</span>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Botón de menú móvil */}
            <button
              className="navbar__mobile-toggle"
              onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
              title="Abrir menú principal"
            >
              <span className="navbar__mobile-line"></span>
              <span className="navbar__mobile-line"></span>
              <span className="navbar__mobile-line"></span>
            </button>
          </div>
        </div>
      </div>

      {/* Menú móvil */}
      {menuMovilAbierto && (
        <div className="navbar__mobile-menu">
          <div className="navbar__mobile-header">
            <div className="navbar__mobile-user">
              <div className="navbar__mobile-info">
                <div className="navbar__mobile-name">
                  {usuario?.primer_nombre} {usuario?.primer_apellido}
                </div>
                <div className="navbar__mobile-email">{usuario?.correo}</div>
                <div className="navbar__mobile-role">
                  {esAdmin() ? 'Administrador' : 'Usuario'}
                </div>
              </div>
            </div>
          </div>

          <div className="navbar__mobile-nav">
            {enlacesNavegacion.map((enlace) => (
              <Link
                key={enlace.ruta}
                to={enlace.ruta}
                className={`navbar__mobile-link ${
                  location.pathname === enlace.ruta ? 'navbar__mobile-link--active' : ''
                }`}
                onClick={() => setMenuMovilAbierto(false)}
              >
                <span className="navbar__mobile-icon">{enlace.icono}</span>
                <div className="navbar__mobile-content">
                  <span className="navbar__mobile-text">{enlace.nombre}</span>
                  <span className="navbar__mobile-desc">{enlace.descripcion}</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="navbar__mobile-footer">
            {enlacesUsuario.map((enlace) => (
              <Link
                key={enlace.ruta}
                to={enlace.ruta}
                className="navbar__mobile-link"
                onClick={() => setMenuMovilAbierto(false)}
              >
                <span className="navbar__mobile-icon">{enlace.icono}</span>
                <div className="navbar__mobile-content">
                  <span className="navbar__mobile-text">{enlace.nombre}</span>
                  <span className="navbar__mobile-desc">{enlace.descripcion}</span>
                </div>
              </Link>
            ))}
            <button
              className="navbar__mobile-link navbar__mobile-link--logout"
              onClick={() => {
                setMenuMovilAbierto(false);
                manejarCerrarSesion();
              }}
            >
              <span className="navbar__mobile-icon"><i className="fas fa-sign-out-alt"></i></span>
              <div className="navbar__mobile-content">
                <span className="navbar__mobile-text">Cerrar Sesión</span>
                <span className="navbar__mobile-desc">Salir de la aplicación</span>
              </div>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;