import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import '../assets/Pages.css';

const Dashboard = () => {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [datos, setDatos] = useState({
    misGastos: [],
    misGrupos: [],
    pagosRecientes: [],
    estadisticas: {
      totalGastado: 0,
      totalPorPagar: 0,
      gruposActivos: 0,
      gastosNoLiquidados: 0
    }
  });

  useEffect(() => {
    // Prueba de conectividad y autenticación automática para desarrollo
    inicializarSesion();
    cargarDatos();
  }, []);

  const inicializarSesion = async () => {
    try {
      console.log('🔍 Inicializando sesión...');
      
      // Si no hay token, obtener uno temporal para desarrollo
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('🔑 No hay token, obteniendo token temporal...');
        const authResponse = await api.get('/auth/test-login');
        if (authResponse.data.access_token) {
          localStorage.setItem('token', authResponse.data.access_token);
          localStorage.setItem('usuario', JSON.stringify(authResponse.data.usuario));
          console.log('✅ Token temporal configurado');
        }
      }
    } catch (error) {
      console.error('❌ Error de inicialización:', error);
    }
  };

  const cargarDatos = async () => {
    try {
      setLoading(true);
      setError('');

      const [resGastos, resGrupos, resPagos] = await Promise.all([
        api.get('/gastos/mis-gastos'),
        api.get('/grupos/'),
        api.get('/pagos/usuario')
      ]);

      const gastos = resGastos.data?.gastos || [];
      const grupos = resGrupos.data?.grupos || [];
      const pagos = resPagos.data?.pagos || [];
      
      console.log('📊 Datos cargados:', { gastos: gastos.length, grupos: grupos.length, pagos: pagos.length });
      console.log('🔍 Estructura de grupos:', grupos.length > 0 ? grupos[0] : 'No hay grupos');
      
      const totalGastado = gastos
        .filter(g => g.mi_participacion?.pagado)
        .reduce((sum, g) => sum + (g.mi_participacion?.monto_asignado || 0), 0);
      
      const totalPorPagar = gastos
        .filter(g => !g.mi_participacion?.pagado)
        .reduce((sum, g) => sum + (g.mi_participacion?.monto_asignado || 0), 0);

      setDatos({
        misGastos: gastos,
        misGrupos: grupos,
        pagosRecientes: pagos,
        estadisticas: {
          totalGastado,
          totalPorPagar,
          gruposActivos: grupos.filter(g => g.activo).length,
          gastosNoLiquidados: gastos.filter(g => !g.mi_participacion?.pagado).length
        }
      });
    } catch (error) {
      console.error('Error al cargar datos:', error);
      setError('Error al cargar los datos del dashboard');
    } finally {
      setLoading(false);
    }
  };

  const { misGastos, misGrupos, pagosRecientes, estadisticas } = datos;

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
        <p className="loading-text">Cargando dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-error">
        <div className="error-icon"><i className="fas fa-exclamation-triangle"></i></div>
        <h2 className="error-title">Error al cargar</h2>
        <p className="error-message">{error}</p>
        <button onClick={cargarDatos} className="btn btn--primary">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__content">
          <h1 className="page-title">
            ¡Hola {usuario?.nombre}! <i className="fas fa-hand-wave"></i>
          </h1>
          <p className="page-subtitle">
            Aquí tienes un resumen de tus finanzas grupales
          </p>
        </div>
        <div className="page-header__actions">
          <button
            onClick={() => navigate('/gastos/nuevo')}
            className="btn btn--primary"
          >
            <i className="fas fa-money-bill-wave"></i> Nuevo Gasto
          </button>
          <button
            onClick={() => navigate('/grupos/nuevo')}
            className="btn btn--secondary"
          >
            <i className="fas fa-users"></i> Nuevo Grupo
          </button>
        </div>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card stat-card--primary">
          <div className="stat-card__icon"><i className="fas fa-credit-card"></i></div>
          <div className="stat-card__content">
            <div className="stat-card__value">${estadisticas.totalGastado.toLocaleString()}</div>
            <div className="stat-card__label">Total Gastado</div>
          </div>
        </div>
        <div className="stat-card stat-card--warning">
          <div className="stat-card__icon"><i className="fas fa-hourglass-half"></i></div>
          <div className="stat-card__content">
            <div className="stat-card__value">${estadisticas.totalPorPagar.toLocaleString()}</div>
            <div className="stat-card__label">Por Pagar</div>
          </div>
        </div>
        <div className="stat-card stat-card--success">
          <div className="stat-card__icon"><i className="fas fa-user-friends"></i></div>
          <div className="stat-card__content">
            <div className="stat-card__value">{estadisticas.gruposActivos}</div>
            <div className="stat-card__label">Grupos Activos</div>
          </div>
        </div>
        <div className="stat-card stat-card--danger">
          <div className="stat-card__icon"><i className="fas fa-exclamation-circle"></i></div>
          <div className="stat-card__content">
            <div className="stat-card__value">{estadisticas.gastosNoLiquidados}</div>
            <div className="stat-card__label">Gastos Pendientes</div>
          </div>
        </div>
      </div>

      <div className="content-grid">
        <div className="content-grid__main">
          <div className="list-card">
            <div className="list-card__header">
              <h2 className="list-card__title">Mis Gastos Recientes</h2>
              <button
                onClick={() => navigate('/gastos')}
                className="btn btn--sm btn--outline"
              >
                Ver todos
              </button>
            </div>
            <div className="list-card__body">
              {misGastos.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__icon"><i className="fas fa-receipt"></i></div>
                  <h4 className="empty-state__title">Sin gastos</h4>
                  <p className="empty-state__message">
                    Aún no tienes gastos registrados.
                  </p>
                  <div className="empty-state__actions">
                    <button
                      onClick={() => navigate('/gastos/nuevo')}
                      className="btn btn--sm btn--secondary"
                    >
                      <i className="fas fa-plus-circle"></i> Agregar gasto
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {misGastos.slice(0, 4).map(gasto => {
                    const participante = gasto.participantes?.find(p => p.usuario_id === usuario?.id);
                    const monto = participante?.monto_asignado || 0;
                    const pagado = participante?.pagado || false;
                    
                    return (
                      <div
                        key={gasto.id}
                        className="list-item"
                        onClick={() => navigate(`/gastos/${gasto.id}`)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="list-item__icon"><i className="fas fa-money-bill-wave"></i></div>
                        <div className="list-item__content">
                          <div className="list-item__title">{gasto.descripcion}</div>
                          <div className="list-item__subtitle">{gasto.grupo?.nombre}</div>
                        </div>
                        <div className="list-item__meta">
                          <div className="list-item__amount">${monto.toLocaleString()}</div>
                          <div className={`list-item__badge ${pagado ? 'badge--success' : 'badge--warning'}`}>
                            {pagado ? 'Pagado' : 'Pendiente'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {misGastos.length > 4 && (
                    <div className="list-item" onClick={() => navigate('/gastos')} style={{ cursor: 'pointer', justifyContent: 'center', color: 'var(--color-primary)' }}>
                      Ver todos los gastos →
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="list-card">
            <div className="list-card__header">
              <h2 className="list-card__title">Mis Grupos</h2>
              <button
                onClick={() => navigate('/grupos')}
                className="btn btn--sm btn--outline"
              >
                Ver todos
              </button>
            </div>
            <div className="list-card__body">
              {misGrupos.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__icon"><i className="fas fa-users"></i></div>
                  <h4 className="empty-state__title">Sin grupos</h4>
                  <p className="empty-state__message">
                    Aún no perteneces a ningún grupo.
                  </p>
                  <div className="empty-state__actions">
                    <button
                      onClick={() => navigate('/grupos/nuevo')}
                      className="btn btn--sm btn--secondary"
                    >
                      <i className="fas fa-users"></i> Crear grupo
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {misGrupos.slice(0, 4).map(grupo => {
                    // Debugging: mostrar la estructura del grupo
                    console.log('📋 Grupo:', grupo);
                    
                    // Intentar obtener el número de miembros de diferentes campos posibles
                    const numeroMiembros = grupo.total_miembros || 
                                         grupo.miembros?.length || 
                                         grupo.cantidad_miembros || 
                                         grupo.num_miembros ||
                                         grupo.members_count ||
                                         0;
                    
                    return (
                    <div
                      key={grupo.id}
                      className="list-item"
                      onClick={() => navigate(`/grupos/${grupo.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="list-item__icon"><i className="fas fa-users"></i></div>
                      <div className="list-item__content">
                        <div className="list-item__title">{grupo.nombre}</div>
                        <div className="list-item__subtitle">{grupo.descripcion}</div>
                      </div>
                      <div className="list-item__meta">
                        <div className="list-item__count">
                          {numeroMiembros} miembros
                        </div>
                        <div className={`list-item__badge ${grupo.activo ? 'badge--success' : 'badge--muted'}`}>
                          {grupo.activo ? 'Activo' : 'Inactivo'}
                        </div>
                      </div>
                    </div>
                    );
                  })}
                  {misGrupos.length > 4 && (
                    <div className="list-item" onClick={() => navigate('/grupos')} style={{ cursor: 'pointer', justifyContent: 'center', color: 'var(--color-primary)' }}>
                      Ver todos los grupos →
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="content-grid__sidebar">
          <div className="list-card">
            <div className="list-card__header">
              <h2 className="list-card__title">Pagos Recientes</h2>
            </div>
            <div className="list-card__body">
              {pagosRecientes.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__icon"><i className="fas fa-credit-card"></i></div>
                  <h4 className="empty-state__title">Sin pagos</h4>
                  <p className="empty-state__message">
                    No hay pagos recientes para mostrar.
                  </p>
                </div>
              ) : (
                pagosRecientes.slice(0, 5).map(pago => (
                  <div key={pago.id} className="list-item">
                    <div className="list-item__icon"><i className="fas fa-credit-card"></i></div>
                    <div className="list-item__content">
                      <div className="list-item__title">${pago.monto.toLocaleString()}</div>
                      <div className="list-item__subtitle">{pago.descripcion}</div>
                    </div>
                    <div className="list-item__meta">
                      <div className="list-item__date">
                        {new Date(pago.fecha_pago).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="action-card">
            <h3 className="action-card__title">Acciones Rápidas</h3>
            <div className="action-card__list">
              <button
                onClick={() => navigate('/gastos/nuevo')}
                className="action-item action-item--primary"
              >
                <div className="action-item__icon"><i className="fas fa-dollar-sign"></i></div>
                <div className="action-item__content">
                  <div className="action-item__title">Agregar Gasto</div>
                  <div className="action-item__subtitle">Registra un nuevo gasto</div>
                </div>
              </button>
              <button
                onClick={() => navigate('/grupos/nuevo')}
                className="action-item action-item--success"
              >
                <div className="action-item__icon"><i className="fas fa-users"></i></div>
                <div className="action-item__content">
                  <div className="action-item__title">Crear Grupo</div>
                  <div className="action-item__subtitle">Forma un nuevo grupo</div>
                </div>
              </button>
              <button
                onClick={() => navigate('/pagos')}
                className="action-item action-item--info"
              >
                <div className="action-item__icon"><i className="fas fa-list"></i></div>
                <div className="action-item__content">
                  <div className="action-item__title">Ver Pagos</div>
                  <div className="action-item__subtitle">Historial de pagos</div>
                </div>
              </button>
              <button
                onClick={() => navigate('/reportes')}
                className="action-item action-item--warning"
              >
                <div className="action-item__icon"><i className="fas fa-chart-bar"></i></div>
                <div className="action-item__content">
                  <div className="action-item__title">Reportes</div>
                  <div className="action-item__subtitle">Ver estadísticas</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
