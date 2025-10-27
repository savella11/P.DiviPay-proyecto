import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';
import '../assets/Pages.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { esAdmin } = useAuth();
  
  const [estadisticas, setEstadisticas] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Verificar que el usuario sea admin
    if (!esAdmin()) {
      navigate('/dashboard');
      return;
    }

    cargarEstadisticas();
  }, [esAdmin, navigate]);

  const cargarEstadisticas = async () => {
    try {
      setCargando(true);
      const response = await adminService.obtenerDashboard();
      setEstadisticas(response.data);
    } catch (error) {
      setError('Error al cargar estadísticas del dashboard');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
        <p className="loading-text">Cargando dashboard de administración...</p>
      </div>
    );
  }

  if (!estadisticas) {
    return (
      <div className="page-error">
        <div className="error-icon">⚠️</div>
        <h2 className="error-title">Error al cargar</h2>
        <p className="error-message">No se pudieron cargar los datos</p>
        <button onClick={cargarEstadisticas} className="btn btn--primary">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div className="admin-header__main">
          <h1>
            Dashboard central para gestionar DiviPay
          </h1>
        </div>
      </div>

      {error && (
        <div className="alert alert--error">
          <div className="alert__icon">⚠️</div>
          <div className="alert__content">
            <p className="alert__message">{error}</p>
          </div>
          <button 
            onClick={() => setError('')}
            className="alert__close"
          >
            ✕
          </button>
        </div>
      )}

      <div className="admin-navigation">
        <h3 className="admin-nav-title">Gestión Rápida</h3>
        <div className="admin-nav-grid">
          <button 
            onClick={() => navigate('/admin/usuarios')}
            className="admin-nav-card"
          >
            <div className="admin-nav-card__icon"><i className="fas fa-users"></i></div>
            <div className="admin-nav-card__content">
              <div className="admin-nav-card__title">Usuarios</div>
              <div className="admin-nav-card__subtitle">Gestionar usuarios</div>
            </div>
          </button>
          
          <button 
            onClick={() => navigate('/admin/grupos')}
            className="admin-nav-card"
          >
            <div className="admin-nav-card__icon"><i className="fas fa-building"></i></div>
            <div className="admin-nav-card__content">
              <div className="admin-nav-card__title">Grupos</div>
              <div className="admin-nav-card__subtitle">Administrar grupos</div>
            </div>
          </button>
          
          <button 
            onClick={() => navigate('/admin/gastos')}
            className="admin-nav-card"
          >
            <div className="admin-nav-card__icon"><i className="fas fa-dollar-sign"></i></div>
            <div className="admin-nav-card__content">
              <div className="admin-nav-card__title">Gastos</div>
              <div className="admin-nav-card__subtitle">Revisar gastos</div>
            </div>
          </button>
          
          <button 
            onClick={() => navigate('/admin/pagos')}
            className="admin-nav-card"
          >
            <div className="admin-nav-card__icon"><i className="fas fa-credit-card"></i></div>
            <div className="admin-nav-card__content">
              <div className="admin-nav-card__title">Pagos</div>
              <div className="admin-nav-card__subtitle">Gestionar pagos</div>
            </div>
          </button>
          
          <button 
            onClick={() => navigate('/admin/invitaciones')}
            className="admin-nav-card"
          >
            <div className="admin-nav-card__icon"><i className="fas fa-envelope"></i></div>
            <div className="admin-nav-card__content">
              <div className="admin-nav-card__title">Invitaciones</div>
              <div className="admin-nav-card__subtitle">Revisar invitaciones</div>
            </div>
          </button>
        </div>
      </div>

      <div className="admin-content">
        <div className="admin-section">
          <h2 className="admin-section-title"><i className="fas fa-chart-bar"></i> Estadísticas Generales</h2>
          
          <div className="admin-stats-grid">
            <div className="admin-stat-card admin-stat-card--users">
              <div className="admin-stat-card__header">
                <div className="admin-stat-card__icon"><i className="fas fa-users"></i></div>
                <h3 className="admin-stat-card__title">Usuarios</h3>
              </div>
              <div className="admin-stat-card__stats">
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.usuarios.total}</span>
                  <span className="admin-stat-item__label">Total</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.usuarios.verificados}</span>
                  <span className="admin-stat-item__label">Verificados</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.usuarios.activos}</span>
                  <span className="admin-stat-item__label">Activos</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.usuarios.nuevos_este_mes}</span>
                  <span className="admin-stat-item__label">Nuevos este mes</span>
                </div>
              </div>
            </div>

            <div className="admin-stat-card admin-stat-card--groups">
              <div className="admin-stat-card__header">
                <div className="admin-stat-card__icon"><i className="fas fa-building"></i></div>
                <h3 className="admin-stat-card__title">Grupos</h3>
              </div>
              <div className="admin-stat-card__stats">
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.grupos.total}</span>
                  <span className="admin-stat-item__label">Total</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.grupos.activos}</span>
                  <span className="admin-stat-item__label">Activos</span>
                </div>
              </div>
            </div>

            <div className="admin-stat-card admin-stat-card--expenses">
              <div className="admin-stat-card__header">
                <div className="admin-stat-card__icon"><i className="fas fa-dollar-sign"></i></div>
                <h3 className="admin-stat-card__title">Gastos</h3>
              </div>
              <div className="admin-stat-card__stats">
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.gastos.total}</span>
                  <span className="admin-stat-item__label">Total</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">${estadisticas.gastos.monto_total.toLocaleString()}</span>
                  <span className="admin-stat-item__label">Monto total</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.gastos.nuevos_este_mes}</span>
                  <span className="admin-stat-item__label">Nuevos este mes</span>
                </div>
              </div>
            </div>

            <div className="admin-stat-card admin-stat-card--payments">
              <div className="admin-stat-card__header">
                <div className="admin-stat-card__icon"><i className="fas fa-credit-card"></i></div>
                <h3 className="admin-stat-card__title">Pagos</h3>
              </div>
              <div className="admin-stat-card__stats">
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.pagos.total}</span>
                  <span className="admin-stat-item__label">Total</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.pagos.pendientes}</span>
                  <span className="admin-stat-item__label">Pendientes</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.pagos.confirmados}</span>
                  <span className="admin-stat-item__label">Confirmados</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">${estadisticas.pagos.monto_total_confirmado.toLocaleString()}</span>
                  <span className="admin-stat-item__label">Monto confirmado</span>
                </div>
              </div>
            </div>

            <div className="admin-stat-card admin-stat-card--invitations">
              <div className="admin-stat-card__header">
                <div className="admin-stat-card__icon"><i className="fas fa-envelope"></i></div>
                <h3 className="admin-stat-card__title">Invitaciones</h3>
              </div>
              <div className="admin-stat-card__stats">
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.invitaciones.total}</span>
                  <span className="admin-stat-item__label">Total</span>
                </div>
                <div className="admin-stat-item">
                  <span className="admin-stat-item__value">{estadisticas.invitaciones.pendientes}</span>
                  <span className="admin-stat-item__label">Pendientes</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="admin-section">
          <h2 className="admin-section-title"><i className="fas fa-bolt"></i> Acciones Rápidas</h2>
          <div className="admin-actions-grid">
            <button 
              onClick={() => navigate('/admin/usuarios')}
              className="admin-action-card"
            >
              <div className="admin-action-card__icon"><i className="fas fa-users"></i></div>
              <div className="admin-action-card__content">
                <div className="admin-action-card__title">Ver Todos los Usuarios</div>
                <div className="admin-action-card__subtitle">Gestionar perfiles de usuario</div>
              </div>
            </button>
            
            <button 
              onClick={() => navigate('/admin/pagos?estado=pendiente')}
              className="admin-action-card admin-action-card--urgent"
            >
              <div className="admin-action-card__icon"><i className="fas fa-clock"></i></div>
              <div className="admin-action-card__content">
                <div className="admin-action-card__title">
                  Pagos Pendientes ({estadisticas.pagos.pendientes})
                </div>
                <div className="admin-action-card__subtitle">Revisar pagos que requieren atención</div>
              </div>
            </button>
            
            <button 
              onClick={() => navigate('/admin/grupos')}
              className="admin-action-card"
            >
              <div className="admin-action-card__icon"><i className="fas fa-building"></i></div>
              <div className="admin-action-card__content">
                <div className="admin-action-card__title">Gestionar Grupos</div>
                <div className="admin-action-card__subtitle">Administrar grupos de usuarios</div>
              </div>
            </button>
            
            <button 
              onClick={() => navigate('/admin/gastos')}
              className="admin-action-card"
            >
              <div className="admin-action-card__icon"><i className="fas fa-dollar-sign"></i></div>
              <div className="admin-action-card__content">
                <div className="admin-action-card__title">Ver Todos los Gastos</div>
                <div className="admin-action-card__subtitle">Revisar historial de gastos</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;