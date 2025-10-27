import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../assets/Colores.css';
import './Sidebar.css';

const Sidebar = () => {
  const { cerrarSesion, esAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [colapsado, setColapsado] = useState(true); // Iniciar colapsado por defecto

  // Solo mostrar sidebar en rutas de administrador
  if (!esAdmin() || !location.pathname.startsWith('/admin')) {
    return null;
  }

  const manejarCerrarSesion = () => {
    cerrarSesion();
    navigate('/login');
  };

  // Enlaces organizados en orden lógico - Rutas que existen en App.jsx
  const enlacesAdmin = [
    // Dashboard principal
    { ruta: '/admin/dashboard', icono: <i className="fas fa-chart-pie"></i>, titulo: 'Dashboard Administrativo' },
    
    // Gestión de entidades (rutas que existen)
    { ruta: '/admin/usuarios', icono: <i className="fas fa-users"></i>, titulo: 'Gestionar Usuarios' },
    { ruta: '/admin/grupos', icono: <i className="fas fa-building"></i>, titulo: 'Gestionar Grupos' },
    { ruta: '/admin/gastos', icono: <i className="fas fa-money-bill-wave"></i>, titulo: 'Supervisar Gastos' },
    { ruta: '/admin/pagos', icono: <i className="fas fa-credit-card"></i>, titulo: 'Monitorear Pagos' },
    { ruta: '/admin/invitaciones', icono: <i className="fas fa-envelope"></i>, titulo: 'Gestionar Invitaciones' },
    
    // Reportes y análisis
    { ruta: '/reportes', icono: <i className="fas fa-chart-line"></i>, titulo: 'Estadísticas y Métricas' }
  ];

  // Acciones rápidas principales - Usando rutas que existen en App.jsx
  const accionesRapidas = [
    { icono: <i className="fas fa-users"></i>, accion: () => navigate('/admin/usuarios'), titulo: 'Gestionar Usuarios' },
    { icono: <i className="fas fa-building"></i>, accion: () => navigate('/admin/grupos'), titulo: 'Gestionar Grupos' },
    { icono: <i className="fas fa-chart-line"></i>, accion: () => navigate('/reportes'), titulo: 'Ver Reportes' }
  ];

  return (
    <div className={`sidebar ${colapsado ? 'sidebar--collapsed' : ''}`}>
      {/* Header del Sidebar */}
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <div className="sidebar__logo-icon">
            <i className="fas fa-coins sidebar__logo-symbol"></i>
          </div>
        </div>
        <button 
          className="sidebar__toggle"
          onClick={() => setColapsado(!colapsado)}
          title={colapsado ? 'Expandir sidebar' : 'Colapsar sidebar'}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d={colapsado ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} />
          </svg>
        </button>
      </div>

      {/* Acceso Rápido */}
      <div className="sidebar__quick-actions">
        <div className="sidebar__quick-grid">
          {accionesRapidas.map((accion, index) => (
            <button
              key={index}
              className="sidebar__quick-button"
              onClick={accion.accion}
              title={accion.titulo}
            >
              <span className="sidebar__quick-icon">{accion.icono}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Navegación Principal */}
      <nav className="sidebar__nav">
        {enlacesAdmin.map((enlace, index) => (
          <Link
            key={index}
            to={enlace.ruta}
            className={`sidebar__link ${
              location.pathname === enlace.ruta ? 'sidebar__link--active' : ''
            }`}
            title={enlace.titulo}
          >
            <span className="sidebar__link-icon">{enlace.icono}</span>
          </Link>
        ))}
      </nav>

      {/* Footer del Sidebar */}
      <div className="sidebar__footer">
        <Link
          to="/admin/dashboard"
          className="sidebar__link sidebar__link--return"
          title="Volver al panel de usuario"
        >
          <span className="sidebar__link-icon"><i className="fas fa-home"></i></span>
        </Link>
        
        <button
          className="sidebar__link sidebar__link--logout"
          onClick={manejarCerrarSesion}
          title="Cerrar sesión"
        >
          <span className="sidebar__link-icon"><i className="fas fa-sign-out-alt"></i></span>
        </button>
      </div>

      {/* Overlay para móvil */}
      <div className="sidebar__overlay" onClick={() => setColapsado(true)}></div>
    </div>
  );
};

export default Sidebar;