import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { gastosService } from '../services/api';
import '../assets/Pages.css';

const Gastos = () => {
  const navigate = useNavigate();
  
  const [misGastos, setMisGastos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Función para formatear moneda
  const formatearMoneda = (valor) => {
    const numero = parseFloat(valor) || 0;
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numero);
  };

  useEffect(() => {
    cargarMisGastos();
  }, []);

  const cargarMisGastos = async () => {
    try {
      setCargando(true);
      const response = await gastosService.obtenerMisGastos();
      setMisGastos(response.data.gastos);
    } catch (error) {
      setError('Error al cargar gastos');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
        <p className="loading-text">Cargando gastos...</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-receipt"></i>
            Mis Gastos
          </h1>
          <p className="page-subtitle">
            Gestiona todos los gastos en los que participas
          </p>
        </div>
        <div className="page-actions">
          <button
            onClick={() => navigate('/gastos/crear')}
            className="btn btn--primary"
          >
            <i className="fas fa-plus-circle"></i>
            Registrar Nuevo Gasto
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert--error">
          <div className="alert__icon"><i className="fas fa-exclamation-triangle"></i></div>
          <div className="alert__content">
            <p className="alert__message">{error}</p>
          </div>
          <button 
            onClick={() => setError('')}
            className="alert__close"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      <div className="page-content">
        {/* Resumen de estadísticas */}
        <div className="gastos-stats-section">
          <div className="dashboard-stats">
            <div className="stat-card stat-card--warning">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-exclamation-triangle"></i>
                </div>
                <div className="stat-card__title">Pendiente de Pago</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">
                  {formatearMoneda(misGastos.reduce((total, gasto) => {
                    const montoDebe = gasto.mi_participacion?.monto_debe || gasto.mi_participacion?.monto_asignado || 0;
                    return total + (gasto.mi_participacion?.pagado ? 0 : montoDebe);
                  }, 0))}
                </div>
                <div className="stat-card__label">Total a Pagar</div>
              </div>
            </div>
            
            <div className="stat-card stat-card--success">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-check-circle"></i>
                </div>
                <div className="stat-card__title">Ya Pagado</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">
                  {formatearMoneda(misGastos.reduce((total, gasto) => {
                    const montoDebe = gasto.mi_participacion?.monto_debe || gasto.mi_participacion?.monto_asignado || 0;
                    return total + (gasto.mi_participacion?.pagado ? montoDebe : 0);
                  }, 0))}
                </div>
                <div className="stat-card__label">Total Pagado</div>
              </div>
            </div>
            
            <div className="stat-card stat-card--primary">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-receipt"></i>
                </div>
                <div className="stat-card__title">Participación</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">{misGastos.length}</div>
                <div className="stat-card__label">Gastos Participando</div>
              </div>
            </div>
          </div>
        </div>

        <div className="content-header">
          <h2 className="content-title">
            Gastos donde participas ({misGastos.length})
          </h2>
        </div>

        {misGastos.length === 0 ? (
          <div className="empty-state empty-state--large">
            <div className="empty-state__icon">
              <i className="fas fa-money-bill-wave"></i>
            </div>
            <h3 className="empty-state__title">No tienes gastos registrados</h3>
            <p className="empty-state__message">
              Cuando registres o participes en gastos, aparecerán aquí para que puedas realizar el seguimiento de tus pagos.
            </p>
            <div className="empty-state__actions">
              <button
                onClick={() => navigate('/gastos/crear')}
                className="btn btn--primary"
              >
                <i className="fas fa-plus"></i> 
                Registrar Mi Primer Gasto
              </button>
            </div>
          </div>
        ) : (
          <div className="expenses-list">
            {misGastos.map(gasto => (
              <div key={gasto.id} className="expense-card">
                <div className="expense-card__main">
                  <div className="expense-card__header">
                    <h3 className="expense-card__title">{gasto.descripcion}</h3>
                    <div className="expense-card__amount">
                      {formatearMoneda(gasto.monto)}
                    </div>
                  </div>
                  
                  <div className="expense-card__meta">
                    <div className="expense-meta-item">
                      <span className="expense-meta-item__icon"><i className="fas fa-calendar-alt"></i></span>
                      <span className="expense-meta-item__text">
                        {new Date(gasto.fecha_gasto).toLocaleDateString()}
                      </span>
                    </div>
                    {gasto.categoria && (
                      <div className="expense-meta-item">
                        <span className="expense-meta-item__icon"><i className="fas fa-tag"></i></span>
                        <span className="expense-meta-item__text">{gasto.categoria}</span>
                      </div>
                    )}
                  </div>

                  {gasto.mi_participacion && (
                    <div className="expense-card__participation">
                      <h4 className="participation__title">Tu participación:</h4>
                      <div className="participation__details">
                        <div className="participation__item">
                          <span className="participation__label">Porcentaje:</span>
                          <span className="participation__value">{gasto.mi_participacion.porcentaje}%</span>
                        </div>
                        <div className="participation__item">
                          <span className="participation__label">Debes pagar:</span>
                          <span className="participation__value">
                            {formatearMoneda(gasto.mi_participacion.monto_debe || gasto.mi_participacion.monto_asignado || 0)}
                          </span>
                        </div>
                        <div className="participation__item">
                          <span className="participation__label">Estado:</span>
                          <span className={`participation__status ${gasto.mi_participacion.pagado ? 'status--paid' : 'status--pending'}`}>
                            {gasto.mi_participacion.pagado ? <><i className="fas fa-check-circle"></i> Pagado</> : <><i className="fas fa-clock"></i> Pendiente</>}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="expense-card__actions">
                  <button
                    onClick={() => navigate(`/gastos/${gasto.id}`)}
                    className="btn btn--sm btn--outline"
                  >
                    <i className="fas fa-eye"></i> Ver Detalles
                  </button>
                  
                  {!gasto.mi_participacion?.pagado && (
                    <button 
                      onClick={() => navigate(`/gastos/${gasto.id}/pagar`)}
                      className="btn btn--sm btn--success"
                    >
                      <i className="fas fa-credit-card"></i>
                      Realizar Pago
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Gastos;