import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';

const AdminPagos = () => {
  const navigate = useNavigate();
  const { esAdmin } = useAuth();
  
  const [pagos, setPagos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({
    estado: '',
    gasto: '',
    usuario: ''
  });
  const [paginacion, setPaginacion] = useState({
    pagina: 1,
    porPagina: 20,
    total: 0,
    paginas: 0
  });

  const cargarPagos = useCallback(async () => {
    try {
      setCargando(true);
      const params = {
        pagina: paginacion.pagina,
        por_pagina: paginacion.porPagina,
        ...filtros
      };
      
      const response = await adminService.obtenerPagosAdmin(params);
      setPagos(response.data.pagos);
      setPaginacion(prev => ({
        ...prev,
        total: response.data.total,
        paginas: response.data.paginas
      }));
    } catch (error) {
      setError('Error al cargar pagos');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  }, [filtros, paginacion.pagina, paginacion.porPagina]);

  useEffect(() => {
    if (!esAdmin()) {
      navigate('/dashboard');
      return;
    }
    cargarPagos();
  }, [esAdmin, navigate, cargarPagos]);

  const manejarFiltroChange = (campo, valor) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
    setPaginacion(prev => ({ ...prev, pagina: 1 }));
  };

  const actualizarEstadoPago = async (pagoId, nuevoEstado, notas = '') => {
    if (window.confirm(`¿Confirmar ${nuevoEstado} del pago?`)) {
      try {
        await adminService.actualizarEstadoPago(pagoId, nuevoEstado, notas);
        cargarPagos();
      } catch (error) {
        setError('Error al actualizar el estado del pago');
        console.error('Error:', error);
      }
    }
  };

  const cambiarPagina = (nuevaPagina) => {
    setPaginacion(prev => ({ ...prev, pagina: nuevaPagina }));
  };

  const formatearMonto = (monto) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP'
    }).format(monto);
  };

  if (cargando) {
    return (
      <div className="page-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p className="loading-text">Cargando pagos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div className="admin-header__main">
          <h1 className="admin-title">
            <i className="fas fa-credit-card"></i> Gestión de Pagos
          </h1>
          <p className="admin-subtitle">
            Administra todos los pagos del sistema DiviPay
          </p>
        </div>
        <div className="admin-header__actions">
          <button
            onClick={() => navigate('/admin')}
            className="btn btn--secondary btn--sm"
          >
            <i className="fas fa-arrow-left"></i> Volver al Dashboard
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
            ✕
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="admin-section">
        <h3 className="admin-section-title"><i className="fas fa-search"></i> Filtros de Búsqueda</h3>
        <div className="admin-filters-grid">
          <div className="form-group">
            <label className="form-label">
              Estado del Pago
            </label>
            <select
              value={filtros.estado}
              onChange={(e) => manejarFiltroChange('estado', e.target.value)}
              className="form-select"
            >
              <option value="">Todos los estados</option>
              <option value="pendiente">Pendientes</option>
              <option value="confirmado">Confirmados</option>
              <option value="rechazado">Rechazados</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              Buscar Gasto
            </label>
            <input
              type="text"
              value={filtros.gasto}
              onChange={(e) => manejarFiltroChange('gasto', e.target.value)}
              placeholder="Descripción del gasto..."
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Buscar Usuario
            </label>
            <input
              type="text"
              value={filtros.usuario}
              onChange={(e) => manejarFiltroChange('usuario', e.target.value)}
              placeholder="Nombre del usuario..."
              className="form-input"
            />
          </div>
        </div>
      </div>

      {/* Tabla de pagos */}
      <div className="admin-section">
        <div className="admin-table-header">
          <h3 className="admin-section-title">
            <i className="fas fa-chart-line"></i> Lista de Pagos ({paginacion.total})
          </h3>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead className="admin-table__head">
              <tr>
                <th className="admin-table__header">Gasto</th>
                <th className="admin-table__header">Usuario</th>
                <th className="admin-table__header">Monto</th>
                <th className="admin-table__header">Estado</th>
                <th className="admin-table__header">Fecha</th>
                <th className="admin-table__header admin-table__header--actions">Acciones</th>
              </tr>
            </thead>
            <tbody className="admin-table__body">
              {pagos.map((pago) => (
                <tr key={pago.id} className="admin-table__row">
                  <td className="admin-table__cell">
                    <div className="expense-info">
                      <div className="expense-info__description">
                        <i className="fas fa-file-alt"></i> {pago.gasto_info?.descripcion || 'Sin descripción'}
                      </div>
                      <div className="expense-info__group">
                        <i className="fas fa-building"></i> Grupo: {pago.gasto_info?.grupo_nombre || 'Sin grupo'}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="user-info">
                      <div className="user-info__name">
                        <i className="fas fa-user"></i> {pago.usuario_info?.primer_nombre} {pago.usuario_info?.primer_apellido}
                      </div>
                      <div className="user-info__email">
                        <i className="fas fa-envelope"></i> {pago.usuario_info?.correo}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="amount-info">
                      <div className="amount-info__value">
                        <i className="fas fa-dollar-sign"></i> {formatearMonto(pago.monto)}
                      </div>
                      {pago.numero_referencia && (
                        <div className="amount-info__reference">
                          <i className="fas fa-hashtag"></i> Ref: {pago.numero_referencia}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <span className={`admin-badge admin-badge--sm ${
                      pago.estado === 'confirmado' ? 'admin-badge--success' :
                      pago.estado === 'pendiente' ? 'admin-badge--warning' :
                      'admin-badge--error'
                    }`}>
                      {pago.estado === 'confirmado' && <i className="fas fa-check-circle"></i>}
                      {pago.estado === 'pendiente' && <i className="fas fa-clock"></i>}
                      {pago.estado === 'rechazado' && <i className="fas fa-times-circle"></i>}
                      {' '}{pago.estado.charAt(0).toUpperCase() + pago.estado.slice(1)}
                    </span>
                  </td>
                  <td className="admin-table__cell">
                    <div className="date-info">
                      <div className="date-info__payment">
                        <i className="fas fa-calendar-alt"></i> {new Date(pago.fecha_pago).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                      {pago.fecha_confirmacion && (
                        <div className="date-info__confirmed">
                          <i className="fas fa-check"></i> Confirmado: {new Date(pago.fecha_confirmacion).toLocaleDateString('es-ES', {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="admin-table__cell admin-table__cell--actions">
                    <div className="table-actions">
                      {pago.estado === 'pendiente' && (
                        <>
                          <button
                            onClick={() => actualizarEstadoPago(pago.id, 'confirmado')}
                            className="btn btn--sm btn--success"
                            title="Confirmar pago"
                          >
                            <i className="fas fa-check"></i> Confirmar
                          </button>
                          <button
                            onClick={() => actualizarEstadoPago(pago.id, 'rechazado', 'Rechazado por administrador')}
                            className="btn btn--sm btn--error"
                            title="Rechazar pago"
                          >
                            <i className="fas fa-times"></i> Rechazar
                          </button>
                        </>
                      )}
                      {pago.estado === 'confirmado' && (
                        <button
                          onClick={() => actualizarEstadoPago(pago.id, 'pendiente')}
                          className="btn btn--sm btn--warning"
                          title="Revertir a pendiente"
                        >
                          <i className="fas fa-undo"></i> Revertir
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {paginacion.paginas > 1 && (
          <div className="admin-pagination">
            <div className="admin-pagination__info">
              <i className="fas fa-info-circle"></i> Mostrando {((paginacion.pagina - 1) * paginacion.porPagina) + 1} a{' '}
              {Math.min(paginacion.pagina * paginacion.porPagina, paginacion.total)} de{' '}
              {paginacion.total} pagos
            </div>
            <div className="admin-pagination__controls">
              <button
                onClick={() => cambiarPagina(paginacion.pagina - 1)}
                disabled={paginacion.pagina === 1}
                className="btn btn--sm btn--secondary"
              >
                ← Anterior
              </button>
              <div className="admin-pagination__pages">
                {[...Array(paginacion.paginas)].map((_, index) => (
                  <button
                    key={index + 1}
                    onClick={() => cambiarPagina(index + 1)}
                    className={`btn btn--sm ${
                      paginacion.pagina === index + 1
                        ? 'btn--primary'
                        : 'btn--outline'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
              <button
                onClick={() => cambiarPagina(paginacion.pagina + 1)}
                disabled={paginacion.pagina === paginacion.paginas}
                className="btn btn--sm btn--secondary"
              >
                Siguiente →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPagos;