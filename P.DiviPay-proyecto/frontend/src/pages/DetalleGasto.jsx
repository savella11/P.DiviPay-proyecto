import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gastosService, pagosService, gruposService } from '../services/api';

const DetalleGasto = () => {
  const { id } = useParams();
  const { usuario } = useAuth();
  
  const [gasto, setGasto] = useState(null);
  const [participantes, setParticipantes] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [grupo, setGrupo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [mostrarFormPago, setMostrarFormPago] = useState(false);
  const [datosPago, setDatosPago] = useState({
    numero_referencia: '',
    notas: ''
  });

  const cargarDetalleGasto = useCallback(async () => {
    try {
      setCargando(true);
      
      const [gastoRes, pagosRes] = await Promise.all([
        gastosService.obtenerGasto(id),
        pagosService.obtenerPagosGasto(id)
      ]);

      setGasto(gastoRes.data.gasto);
      setParticipantes(gastoRes.data.participantes);
      setPagos(pagosRes.data.pagos);

      // Cargar información del grupo para verificar permisos
      if (gastoRes.data.gasto.grupo_id) {
        const grupoRes = await gruposService.obtenerGrupo(gastoRes.data.gasto.grupo_id);
        setGrupo(grupoRes.data.grupo);
      }
      
    } catch (error) {
      setError('Error al cargar detalles del gasto');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargarDetalleGasto();
  }, [cargarDetalleGasto]);

  const manejarRegistrarPago = async (e) => {
    e.preventDefault();
    
    // Encontrar la participación del usuario actual
    const miParticipacion = participantes.find(p => p.usuario_id === usuario.id);
    if (!miParticipacion) {
      setError('No puedes registrar un pago para este gasto');
      return;
    }

    try {
      await pagosService.registrarPago({
        participante_id: miParticipacion.id,
        monto: miParticipacion.monto_asignado,
        numero_referencia: datosPago.numero_referencia,
        notas: datosPago.notas
      });

      setMensaje('Pago registrado exitosamente');
      setMostrarFormPago(false);
      setDatosPago({ numero_referencia: '', notas: '' });
      cargarDetalleGasto();
    } catch (error) {
      setError(error.response?.data?.error || 'Error al registrar pago');
    }
  };

  const manejarConfirmarPago = async (pagoId) => {
    if (!window.confirm('¿Confirmar este pago?')) return;

    try {
      await pagosService.confirmarPago(pagoId);
      setMensaje('Pago confirmado');
      cargarDetalleGasto();
    } catch (error) {
      setError(error.response?.data?.error || 'Error al confirmar pago');
    }
  };

  if (cargando) {
    return (
      <div className="page-loading">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Cargando detalles del gasto...</p>
        </div>
      </div>
    );
  }

  if (!gasto) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <i className="fas fa-receipt empty-state__icon"></i>
          <h3 className="empty-state__title">Gasto no encontrado</h3>
          <p className="empty-state__text">El gasto que buscas no existe o no tienes permisos para verlo</p>
          <Link to="/gastos" className="btn btn--primary">
            <i className="fas fa-arrow-left"></i>
            Volver a Gastos
          </Link>
        </div>
      </div>
    );
  }

  const miParticipacion = participantes.find(p => p.usuario_id === usuario.id);
  const puedePagar = miParticipacion && !miParticipacion.pagado;
  const esPagador = gasto.pagado_por_id === usuario.id;
  const esCreadorGrupo = grupo && grupo.creador_id === usuario.id;
  const puedeConfirmarPagos = esPagador || esCreadorGrupo;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-receipt"></i>
            Detalle del Gasto
          </h1>
          <p className="page-subtitle">
            {gasto.descripcion} - {gasto.grupo_nombre}
          </p>
        </div>
        <div className="page-actions">
          <Link to={`/grupos/${gasto.grupo_id}`} className="btn btn--outline btn--secondary">
            <i className="fas fa-arrow-left"></i>
            Volver al Grupo
          </Link>
          <Link to="/gastos" className="btn btn--outline btn--primary">
            <i className="fas fa-list"></i>
            Mis Gastos
          </Link>
          <Link to={`/gastos/${id}/pagos`} className="btn btn--primary">
            <i className="fas fa-credit-card"></i>
            Gestionar Pagos
          </Link>
        </div>
      </div>

      <div className="page-content">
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

        {/* Información del gasto */}
        <div className="expense-detail-card">
          <div className="expense-detail-card__header">
            <div className="expense-detail-card__title-section">
              <h2 className="expense-detail-card__title">{gasto.descripcion}</h2>
              <div className="expense-detail-card__amount">
                {new Intl.NumberFormat('es-CO', {
                  style: 'currency',
                  currency: 'COP',
                  minimumFractionDigits: 0
                }).format(gasto.monto)}
              </div>
            </div>
            <div className="expense-detail-card__category">
              <i className="fas fa-tag"></i>
              {gasto.categoria}
            </div>
          </div>

          <div className="expense-detail-info">
            <div className="expense-detail-info__grid">
              <div className="expense-detail-info__item">
                <i className="fas fa-user"></i>
                <div>
                  <span className="expense-detail-info__label">Pagado por</span>
                  <span className="expense-detail-info__value">{gasto.pagado_por_nombre}</span>
                </div>
              </div>
              
              <div className="expense-detail-info__item">
                <i className="fas fa-calendar-alt"></i>
                <div>
                  <span className="expense-detail-info__label">Fecha del gasto</span>
                  <span className="expense-detail-info__value">
                    {new Date(gasto.fecha_gasto).toLocaleDateString('es-CO')}
                  </span>
                </div>
              </div>
              
              <div className="expense-detail-info__item">
                <i className="fas fa-users"></i>
                <div>
                  <span className="expense-detail-info__label">Grupo</span>
                  <span className="expense-detail-info__value">{gasto.grupo_nombre}</span>
                </div>
              </div>
            </div>
          </div>
          
          {miParticipacion && (
            <div className="participation-card">
              <div className="participation-card__header">
                <i className="fas fa-user-circle"></i>
                <h3>Tu participación</h3>
              </div>
              <div className="participation-card__content">
                <div className="participation-card__stat">
                  <span className="participation-card__label">Porcentaje</span>
                  <span className="participation-card__value">{miParticipacion.porcentaje}%</span>
                </div>
                <div className="participation-card__stat">
                  <span className="participation-card__label">Monto asignado</span>
                  <span className="participation-card__value">
                    {new Intl.NumberFormat('es-CO', {
                      style: 'currency',
                      currency: 'COP',
                      minimumFractionDigits: 0
                    }).format(miParticipacion.monto_asignado)}
                  </span>
                </div>
                <div className="participation-card__status">
                  <span className={`participation-status ${miParticipacion.pagado ? 'participation-status--paid' : 'participation-status--pending'}`}>
                    <i className={`fas ${miParticipacion.pagado ? 'fa-check-circle' : 'fa-clock'}`}></i>
                    {miParticipacion.pagado ? 'Pagado' : 'Pendiente'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {puedeConfirmarPagos && (
            <div className="permissions-card">
              <div className="permissions-card__icon">
                <i className="fas fa-shield-alt"></i>
              </div>
              <div className="permissions-card__content">
                <h4 className="permissions-card__title">Permisos de confirmación</h4>
                <p className="permissions-card__description">
                  Puedes confirmar pagos de otros miembros
                </p>
                <span className="permissions-card__reason">
                  {esPagador && esCreadorGrupo 
                    ? 'Como pagador del gasto y creador del grupo'
                    : esPagador 
                      ? 'Como pagador del gasto'
                      : 'Como creador del grupo'
                  }
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Participantes */}
        <div className="participants-section">
          <div className="section-header">
            <h2 className="section-title">
              <i className="fas fa-users"></i>
              Participantes
            </h2>
            <span className="section-count">{participantes.length}</span>
          </div>
          
          <div className="participants-grid">
            {participantes.map(participante => (
              <div key={participante.id} className={`participant-card ${participante.pagado ? 'participant-card--paid' : 'participant-card--pending'}`}>
                <div className="participant-card__header">
                  <div className="participant-card__user">
                    <i className="fas fa-user-circle participant-card__avatar"></i>
                    <h3 className="participant-card__name">{participante.usuario_nombre}</h3>
                  </div>
                  <span className={`participant-status ${participante.pagado ? 'participant-status--paid' : 'participant-status--pending'}`}>
                    <i className={`fas ${participante.pagado ? 'fa-check-circle' : 'fa-clock'}`}></i>
                    {participante.pagado ? 'Pagado' : 'Pendiente'}
                  </span>
                </div>
                
                <div className="participant-card__details">
                  <div className="participant-card__stat">
                    <span className="participant-card__label">Porcentaje</span>
                    <span className="participant-card__value">{participante.porcentaje}%</span>
                  </div>
                  <div className="participant-card__stat">
                    <span className="participant-card__label">Monto</span>
                    <span className="participant-card__value">
                      {new Intl.NumberFormat('es-CO', {
                        style: 'currency',
                        currency: 'COP',
                        minimumFractionDigits: 0
                      }).format(participante.monto_asignado)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Registro de pago */}
        {puedePagar && (
          <div className="payment-section">
            <div className="section-header">
              <h2 className="section-title">
                <i className="fas fa-credit-card"></i>
                Registrar tu Pago
              </h2>
              <button 
                onClick={() => setMostrarFormPago(!mostrarFormPago)}
                className={`btn ${mostrarFormPago ? 'btn--secondary' : 'btn--primary'}`}
              >
                <i className={`fas ${mostrarFormPago ? 'fa-times' : 'fa-plus'}`}></i>
                {mostrarFormPago ? 'Cancelar' : 'Registrar Pago'}
              </button>
            </div>

            {mostrarFormPago && (
              <div className="payment-form-card">
                <div className="payment-amount-display">
                  <div className="payment-amount-display__content">
                    <i className="fas fa-money-bill-wave"></i>
                    <div>
                      <span className="payment-amount-display__label">Monto a pagar</span>
                      <span className="payment-amount-display__value">
                        {new Intl.NumberFormat('es-CO', {
                          style: 'currency',
                          currency: 'COP',
                          minimumFractionDigits: 0
                        }).format(miParticipacion?.monto_asignado)}
                      </span>
                    </div>
                  </div>
                  <p className="payment-amount-display__note">
                    Este monto se registrará automáticamente
                  </p>
                </div>

                <form onSubmit={manejarRegistrarPago} className="payment-form">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-hashtag"></i>
                      Número de Referencia (Opcional)
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={datosPago.numero_referencia}
                      onChange={(e) => setDatosPago(prev => ({ ...prev, numero_referencia: e.target.value }))}
                      placeholder="Ej: Transferencia 123456"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-sticky-note"></i>
                      Notas (Opcional)
                    </label>
                    <textarea
                      className="form-textarea"
                      value={datosPago.notas}
                      onChange={(e) => setDatosPago(prev => ({ ...prev, notas: e.target.value }))}
                      placeholder="Información adicional sobre el pago..."
                      rows="3"
                    />
                  </div>

                  <button type="submit" className="btn btn--success btn--large">
                    <i className="fas fa-check"></i>
                    Confirmar Pago de {new Intl.NumberFormat('es-CO', {
                      style: 'currency',
                      currency: 'COP',
                      minimumFractionDigits: 0
                    }).format(miParticipacion?.monto_asignado)}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* Historial de pagos */}
        <div className="payments-history-section">
          <div className="section-header">
            <h2 className="section-title">
              <i className="fas fa-history"></i>
              Historial de Pagos
            </h2>
            <span className="section-count">{pagos.length}</span>
          </div>
          
          {pagos.length === 0 ? (
            <div className="empty-state">
              <i className="fas fa-receipt empty-state__icon"></i>
              <h3 className="empty-state__title">Sin pagos registrados</h3>
              <p className="empty-state__text">No hay pagos registrados para este gasto</p>
            </div>
          ) : (
            <div className="payments-grid">
              {pagos.map(pago => (
                <div key={pago.id} className={`payment-card ${pago.estado === 'confirmado' ? 'payment-card--confirmed' : 'payment-card--pending'}`}>
                  <div className="payment-card__header">
                    <div className="payment-card__user">
                      <i className="fas fa-user-circle payment-card__avatar"></i>
                      <div>
                        <h3 className="payment-card__name">{pago.usuario_nombre}</h3>
                        <span className="payment-card__amount">
                          {new Intl.NumberFormat('es-CO', {
                            style: 'currency',
                            currency: 'COP',
                            minimumFractionDigits: 0
                          }).format(pago.monto)}
                        </span>
                      </div>
                    </div>
                    <span className={`payment-status ${pago.estado === 'confirmado' ? 'payment-status--confirmed' : 'payment-status--pending'}`}>
                      <i className={`fas ${pago.estado === 'confirmado' ? 'fa-check-circle' : 'fa-clock'}`}></i>
                      {pago.estado === 'confirmado' ? 'Confirmado' : 'Pendiente'}
                    </span>
                  </div>
                  
                  <div className="payment-card__details">
                    <div className="payment-card__info">
                      <div className="payment-card__detail">
                        <i className="fas fa-calendar-alt"></i>
                        <span>Fecha: {new Date(pago.fecha_pago).toLocaleString('es-CO')}</span>
                      </div>
                      
                      {pago.numero_referencia && (
                        <div className="payment-card__detail">
                          <i className="fas fa-hashtag"></i>
                          <span>Referencia: <code>{pago.numero_referencia}</code></span>
                        </div>
                      )}
                      
                      {pago.notas && (
                        <div className="payment-card__detail">
                          <i className="fas fa-sticky-note"></i>
                          <span>Notas: {pago.notas}</span>
                        </div>
                      )}
                      
                      {pago.fecha_confirmacion && (
                        <div className="payment-card__detail">
                          <i className="fas fa-check"></i>
                          <span>Confirmado: {new Date(pago.fecha_confirmacion).toLocaleString('es-CO')}</span>
                        </div>
                      )}
                    </div>
                    
                    {puedeConfirmarPagos && pago.estado === 'pendiente' && (
                      <div className="payment-card__actions">
                        <button 
                          onClick={() => manejarConfirmarPago(pago.id)}
                          className="btn btn--success"
                        >
                          <i className="fas fa-check"></i>
                          Confirmar Pago
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DetalleGasto;