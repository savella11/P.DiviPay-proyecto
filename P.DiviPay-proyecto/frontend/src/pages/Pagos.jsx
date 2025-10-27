import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { pagosService, gruposService } from '../services/api';

// Función para formatear moneda en pesos colombianos
const formatearMoneda = (cantidad) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(cantidad);
};

const Pagos = () => {
  const { usuario } = useAuth();
  
  const [pagos, setPagos] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [filtros, setFiltros] = useState({
    estado: '',
    grupo_id: '',
    tipo: 'todos' // 'enviados', 'recibidos', 'todos'
  });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  useEffect(() => {
    cargarPagos();
  }, [filtros]);

  const cargarDatos = async () => {
    try {
      const gruposRes = await gruposService.obtenerGrupos();
      setGrupos(gruposRes.data.grupos);
      cargarPagos();
    } catch (error) {
      setError('Error al cargar datos');
      console.error('Error:', error);
    }
  };

  const cargarPagos = async () => {
    try {
      setCargando(true);
      const response = await pagosService.obtenerPagosUsuario(filtros);
      setPagos(response.data.pagos);
    } catch (error) {
      setError('Error al cargar pagos');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  };

  const manejarConfirmarPago = async (pagoId) => {
    if (!window.confirm('¿Confirmar este pago?')) return;

    try {
      await pagosService.confirmarPago(pagoId);
      setMensaje('Pago confirmado exitosamente');
      cargarPagos();
    } catch (error) {
      setError(error.response?.data?.error || 'Error al confirmar pago');
    }
  };

  const manejarCambioFiltro = (campo, valor) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
  };

  const limpiarFiltros = () => {
    setFiltros({ estado: '', grupo_id: '', tipo: 'todos' });
  };

  const pagosFiltrados = pagos;

  const estadisticas = {
    total: pagosFiltrados.length,
    confirmados: pagosFiltrados.filter(p => p.estado === 'confirmado').length,
    pendientes: pagosFiltrados.filter(p => p.estado === 'pendiente').length,
    montoTotal: pagosFiltrados.reduce((sum, p) => sum + parseFloat(p.monto), 0),
    montoConfirmado: pagosFiltrados
      .filter(p => p.estado === 'confirmado')
      .reduce((sum, p) => sum + parseFloat(p.monto), 0)
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Cargando historial de pagos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-credit-card"></i>
            Gestión de Pagos
          </h1>
          <p className="page-subtitle">
            Historial completo de pagos enviados y recibidos
          </p>
        </div>
        <div className="page-actions">
          <Link to="/dashboard" className="btn btn--outline btn--secondary">
            <i className="fas fa-chart-line"></i>
            Dashboard
          </Link>
          <Link to="/grupos" className="btn btn--outline btn--primary">
            <i className="fas fa-user-friends"></i>
            Mis Grupos
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert--error">
          <div className="alert__icon">
            <i className="fas fa-exclamation-circle"></i>
          </div>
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

      {mensaje && (
        <div className="alert alert--success">
          <div className="alert__icon">
            <i className="fas fa-check-circle"></i>
          </div>
          <div className="alert__content">
            <p className="alert__message">{mensaje}</p>
          </div>
          <button
            onClick={() => setMensaje('')}
            className="alert__close"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      <div className="page-content">
        {/* Estadísticas de pagos */}
        <div className="pagos-stats-section">
          <div className="dashboard-stats">
            <div className="stat-card stat-card--primary">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-receipt"></i>
                </div>
                <div className="stat-card__title">Total de Pagos</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">{estadisticas.total}</div>
                <div className="stat-card__label">Transacciones</div>
              </div>
            </div>

            <div className="stat-card stat-card--success">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-check-circle"></i>
                </div>
                <div className="stat-card__title">Confirmados</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">{estadisticas.confirmados}</div>
                <div className="stat-card__label">Pagos Procesados</div>
              </div>
            </div>

            <div className="stat-card stat-card--warning">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-hourglass-half"></i>
                </div>
                <div className="stat-card__title">Pendientes</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">{estadisticas.pendientes}</div>
                <div className="stat-card__label">Por Confirmar</div>
              </div>
            </div>

            <div className="stat-card stat-card--primary">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-wallet"></i>
                </div>
                <div className="stat-card__title">Monto Total</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">{formatearMoneda(estadisticas.montoTotal)}</div>
                <div className="stat-card__label">Total Transacciones</div>
              </div>
            </div>

            <div className="stat-card stat-card--success">
              <div className="stat-card__header">
                <div className="stat-card__icon">
                  <i className="fas fa-check-double"></i>
                </div>
                <div className="stat-card__title">Confirmado</div>
              </div>
              <div className="stat-card__content">
                <div className="stat-card__value">{formatearMoneda(estadisticas.montoConfirmado)}</div>
                <div className="stat-card__label">Monto Procesado</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filtros de búsqueda */}
        <div className="content-header">
          <h2 className="content-title">
            <i className="fas fa-filter"></i>
            Filtros de Búsqueda
          </h2>
        </div>

        <div className="admin-filters-grid">
          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-arrows-alt-h"></i>
              Tipo de Pago
            </label>
            <select 
              className="form-select"
              value={filtros.tipo}
              onChange={(e) => manejarCambioFiltro('tipo', e.target.value)}
            >
              <option value="todos">Todos los Pagos</option>
              <option value="enviados">Pagos que Hice</option>
              <option value="recibidos">Pagos que Recibí</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-list-alt"></i>
              Estado
            </label>
            <select 
              className="form-select"
              value={filtros.estado}
              onChange={(e) => manejarCambioFiltro('estado', e.target.value)}
            >
              <option value="">Todos los Estados</option>
              <option value="pendiente">Pendientes</option>
              <option value="confirmado">Confirmados</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-user-friends"></i>
              Grupo
            </label>
            <select 
              className="form-select"
              value={filtros.grupo_id}
              onChange={(e) => manejarCambioFiltro('grupo_id', e.target.value)}
            >
              <option value="">Todos los Grupos</option>
              {grupos.map(grupo => (
                <option key={grupo.id} value={grupo.id}>
                  {grupo.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ visibility: 'hidden' }}>
              Acciones
            </label>
            <button 
              onClick={limpiarFiltros}
              className="btn btn--outline btn--secondary"
              style={{ width: '100%' }}
            >
              <i className="fas fa-times-circle"></i>
              Limpiar Filtros
            </button>
          </div>
        </div>

        {/* Lista de pagos */}
        <div className="content-header">
          <h2 className="content-title">
            <i className="fas fa-history"></i>
            Historial de Pagos ({pagosFiltrados.length})
          </h2>
        </div>

        {pagosFiltrados.length === 0 ? (
          <div className="empty-state empty-state--large">
            <div className="empty-state__icon">
              <i className="fas fa-credit-card"></i>
            </div>
            <h3 className="empty-state__title">No hay pagos disponibles</h3>
            <p className="empty-state__message">
              No se encontraron pagos que coincidan con los filtros seleccionados.
            </p>
            <div className="empty-state__actions">
              <button 
                onClick={limpiarFiltros}
                className="btn btn--primary"
              >
                <i className="fas fa-eye"></i>
                Ver Todos los Pagos
              </button>
            </div>
          </div>
        ) : (
          <div className="payments-list">
            {pagosFiltrados.map(pago => {
              const esPagoPropio = pago.usuario_id === usuario.id;
              const puedeConfirmar = pago.pagado_por_id === usuario.id && pago.estado === 'pendiente';
              
              return (
                <div key={pago.id} className={`payment-card ${pago.estado === 'confirmado' ? 'payment-card--confirmed' : 'payment-card--pending'}`}>
                  <div className="payment-card__main">
                    <div className="payment-card__header">
                      <div className="payment-card__amount-section">
                        <div className="payment-card__amount">{formatearMoneda(pago.monto)}</div>
                        <div className={`payment-card__type ${esPagoPropio ? 'payment-type--sent' : 'payment-type--received'}`}>
                          <i className={`fas ${esPagoPropio ? 'fa-arrow-up' : 'fa-arrow-down'}`}></i>
                          {esPagoPropio ? 'Pago Enviado' : 'Pago Recibido'}
                        </div>
                      </div>
                      <div className={`payment-card__status ${pago.estado === 'confirmado' ? 'status--confirmed' : 'status--pending'}`}>
                        <i className={`fas ${pago.estado === 'confirmado' ? 'fa-check-circle' : 'fa-clock'}`}></i>
                        {pago.estado === 'confirmado' ? 'Confirmado' : 'Pendiente'}
                      </div>
                    </div>

                    <div className="payment-card__details">
                      <div className="payment-details-grid">
                        <div className="payment-detail-item">
                          <div className="payment-detail-item__icon">
                            <i className="fas fa-receipt"></i>
                          </div>
                          <div className="payment-detail-item__content">
                            <span className="payment-detail-item__label">Gasto</span>
                            <span className="payment-detail-item__value">{pago.gasto_descripcion}</span>
                          </div>
                        </div>

                        <div className="payment-detail-item">
                          <div className="payment-detail-item__icon">
                            <i className="fas fa-users"></i>
                          </div>
                          <div className="payment-detail-item__content">
                            <span className="payment-detail-item__label">Grupo</span>
                            <span className="payment-detail-item__value">{pago.grupo_nombre}</span>
                          </div>
                        </div>

                        <div className="payment-detail-item">
                          <div className="payment-detail-item__icon">
                            <i className="fas fa-user"></i>
                          </div>
                          <div className="payment-detail-item__content">
                            <span className="payment-detail-item__label">
                              {esPagoPropio ? 'Pagado a' : 'Recibido de'}
                            </span>
                            <span className="payment-detail-item__value">
                              {esPagoPropio ? pago.pagado_por_nombre : pago.usuario_nombre}
                            </span>
                          </div>
                        </div>

                        <div className="payment-detail-item">
                          <div className="payment-detail-item__icon">
                            <i className="fas fa-calendar"></i>
                          </div>
                          <div className="payment-detail-item__content">
                            <span className="payment-detail-item__label">Fecha del pago</span>
                            <span className="payment-detail-item__value">
                              {new Date(pago.fecha_pago).toLocaleString('es-CO', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>

                        {pago.numero_referencia && (
                          <div className="payment-detail-item">
                            <div className="payment-detail-item__icon">
                              <i className="fas fa-hashtag"></i>
                            </div>
                            <div className="payment-detail-item__content">
                              <span className="payment-detail-item__label">Referencia</span>
                              <span className="payment-detail-item__value">{pago.numero_referencia}</span>
                            </div>
                          </div>
                        )}

                        {pago.fecha_confirmacion && (
                          <div className="payment-detail-item">
                            <div className="payment-detail-item__icon">
                              <i className="fas fa-check-double"></i>
                            </div>
                            <div className="payment-detail-item__content">
                              <span className="payment-detail-item__label">Confirmado el</span>
                              <span className="payment-detail-item__value">
                                {new Date(pago.fecha_confirmacion).toLocaleString('es-CO', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {pago.notas && (
                        <div className="payment-card__notes">
                          <div className="payment-notes__header">
                            <i className="fas fa-sticky-note"></i>
                            <span>Notas adicionales</span>
                          </div>
                          <p className="payment-notes__content">{pago.notas}</p>
                        </div>
                      )}
                    </div>

                    <div className="payment-card__actions">
                      <Link 
                        to={`/gastos/${pago.gasto_id}`}
                        className="btn btn--outline btn--primary"
                      >
                        <i className="fas fa-eye"></i>
                        Ver Gasto
                      </Link>
                      
                      <Link 
                        to={`/grupos/${pago.grupo_id}`}
                        className="btn btn--outline btn--secondary"
                      >
                        <i className="fas fa-users"></i>
                        Ver Grupo
                      </Link>
                      
                      {puedeConfirmar && (
                        <button 
                          onClick={() => manejarConfirmarPago(pago.id)}
                          className="btn btn--success"
                        >
                          <i className="fas fa-check"></i>
                          Confirmar Pago
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Pagos;