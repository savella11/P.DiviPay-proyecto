import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';

const AdminGastos = () => {
  const navigate = useNavigate();
  const { esAdmin } = useAuth();
  
  const [gastos, setGastos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({
    busqueda: '',
    grupo: '',
    categoria: '',
    fecha_inicio: '',
    fecha_fin: ''
  });
  const [paginacion, setPaginacion] = useState({
    pagina: 1,
    porPagina: 20,
    total: 0,
    paginas: 0
  });
  const [gastoEditando, setGastoEditando] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);

  const cargarGastos = useCallback(async () => {
    try {
      setCargando(true);
      const params = {
        pagina: paginacion.pagina,
        por_pagina: paginacion.porPagina,
        ...filtros
      };
      
      const response = await adminService.obtenerGastosAdmin(params);
      setGastos(response.data.gastos);
      setPaginacion(prev => ({
        ...prev,
        total: response.data.total,
        paginas: response.data.paginas
      }));
    } catch (error) {
      setError('Error al cargar gastos');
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
    cargarGastos();
  }, [esAdmin, navigate, cargarGastos]);

  const manejarFiltroChange = (campo, valor) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
    setPaginacion(prev => ({ ...prev, pagina: 1 }));
  };

  const abrirModalEdicion = (gasto = null) => {
    setGastoEditando(gasto || {
      descripcion: '',
      monto: '',
      categoria: '',
      fecha_gasto: ''
    });
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setGastoEditando(null);
  };

  const guardarGasto = async (e) => {
    e.preventDefault();
    try {
      if (gastoEditando.id) {
        await adminService.actualizarGastoAdmin(gastoEditando.id, gastoEditando);
      }
      cargarGastos();
      cerrarModal();
    } catch (error) {
      setError('Error al guardar gasto');
      console.error('Error:', error);
    }
  };

  const eliminarGasto = async (gastoId) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este gasto? Esta acción eliminará también los pagos pendientes asociados.')) {
      try {
        await adminService.eliminarGastoAdmin(gastoId);
        cargarGastos();
      } catch (error) {
        setError('Error al eliminar gasto');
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
          <p className="loading-text">Cargando gastos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">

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
        <div className="admin-filters-grid admin-filters-grid--5">
          <div className="form-group">
            <label className="form-label">
              Buscar Gasto
            </label>
            <input
              type="text"
              value={filtros.busqueda}
              onChange={(e) => manejarFiltroChange('busqueda', e.target.value)}
              placeholder="Descripción del gasto..."
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Grupo
            </label>
            <input
              type="text"
              value={filtros.grupo}
              onChange={(e) => manejarFiltroChange('grupo', e.target.value)}
              placeholder="Nombre del grupo..."
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Categoría
            </label>
            <select
              value={filtros.categoria}
              onChange={(e) => manejarFiltroChange('categoria', e.target.value)}
              className="form-select"
            >
              <option value="">Todas las categorías</option>
              <option value="comida">Comida</option>
              <option value="transporte">Transporte</option>
              <option value="entretenimiento">Entretenimiento</option>
              <option value="servicios">Servicios</option>
              <option value="compras">Compras</option>
              <option value="otros">Otros</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              Fecha Inicio
            </label>
            <input
              type="date"
              value={filtros.fecha_inicio}
              onChange={(e) => manejarFiltroChange('fecha_inicio', e.target.value)}
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Fecha Fin
            </label>
            <input
              type="date"
              value={filtros.fecha_fin}
              onChange={(e) => manejarFiltroChange('fecha_fin', e.target.value)}
              className="form-input"
            />
          </div>
        </div>
      </div>

      {/* Tabla de gastos */}
      <div className="admin-section">
        <div className="admin-table-header">
          <h3 className="admin-section-title">
            <i className="fas fa-chart-line"></i> Lista de Gastos ({paginacion.total})
          </h3>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead className="admin-table__head">
              <tr>
                <th className="admin-table__header">Descripción</th>
                <th className="admin-table__header">Grupo</th>
                <th className="admin-table__header">Monto</th>
                <th className="admin-table__header">Pagado Por</th>
                <th className="admin-table__header">Participantes</th>
                <th className="admin-table__header">Fecha</th>
                <th className="admin-table__header admin-table__header--actions">Acciones</th>
              </tr>
            </thead>
            <tbody className="admin-table__body">
              {gastos.map((gasto) => (
                <tr key={gasto.id} className="admin-table__row">
                  <td className="admin-table__cell">
                    <div className="expense-info">
                      <div className="expense-info__description">
                        <i className="fas fa-file-alt"></i> {gasto.descripcion}
                      </div>
                      <div className="expense-info__category">
                        {gasto.categoria && (
                          <span className="admin-badge admin-badge--sm admin-badge--info">
                            {gasto.categoria === 'comida' && <i className="fas fa-utensils"></i>}
                            {gasto.categoria === 'transporte' && <i className="fas fa-car"></i>}
                            {gasto.categoria === 'entretenimiento' && <i className="fas fa-film"></i>}
                            {gasto.categoria === 'servicios' && <i className="fas fa-wrench"></i>}
                            {gasto.categoria === 'compras' && <i className="fas fa-shopping-bag"></i>}
                            {gasto.categoria === 'otros' && <i className="fas fa-clipboard"></i>}
                            {' '}{gasto.categoria}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="group-ref">
                      <i className="fas fa-building"></i> {gasto.grupo_info?.nombre || 'Sin grupo'}
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="amount-info">
                      <i className="fas fa-dollar-sign"></i> {formatearMonto(gasto.monto)}
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="payer-info">
                      <div className="payer-info__name">
                        <i className="fas fa-user"></i> {gasto.usuario_info?.primer_nombre || 'No disponible'} {gasto.usuario_info?.primer_apellido || ''}
                      </div>
                      <div className="payer-info__email">
                        <i className="fas fa-envelope"></i> {gasto.usuario_info?.correo || 'No disponible'}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="participants-info">
                      <div className="participants-info__count">
                        <i className="fas fa-users"></i> {gasto.total_participantes || 0} participantes
                      </div>
                      <div className="participants-info__payments">
                        <i className="fas fa-credit-card"></i> {gasto.pagos_confirmados || 0} pagos confirmados
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="date-info">
                      <div className="date-info__expense">
                        <i className="fas fa-calendar-alt"></i> {gasto.fecha_gasto ? new Date(gasto.fecha_gasto).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        }) : 'Sin fecha'}
                      </div>
                      <div className="date-info__created">
                        <i className="fas fa-clock"></i> Creado: {new Date(gasto.fecha_creacion).toLocaleDateString('es-ES', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell admin-table__cell--actions">
                    <div className="table-actions">
                      <button
                        onClick={() => navigate(`/gastos/${gasto.id}`)}
                        className="btn btn--sm btn--info"
                        title="Ver detalles del gasto"
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button
                        onClick={() => abrirModalEdicion(gasto)}
                        className="btn btn--sm btn--primary"
                        title="Editar gasto"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        onClick={() => eliminarGasto(gasto.id)}
                        className="btn btn--sm btn--error"
                        title="Eliminar gasto"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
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
              {paginacion.total} gastos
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

      {/* Modal de edición */}
      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal__header">
              <h3 className="modal__title">
                {gastoEditando.id ? <><i className="fas fa-edit"></i> Editar Gasto</> : <><i className="fas fa-plus"></i> Crear Gasto</>}
              </h3>
              <button 
                onClick={cerrarModal}
                className="modal__close"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={guardarGasto} className="modal__content">
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-align-left"></i> Descripción del Gasto *
                </label>
                <input
                  type="text"
                  value={gastoEditando.descripcion}
                  onChange={(e) => setGastoEditando(prev => ({ ...prev, descripcion: e.target.value }))}
                  required
                  className="form-input"
                  placeholder="Describe en qué se gastó el dinero..."
                />
              </div>
              
              <div className="form-grid form-grid--2">
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-dollar-sign"></i> Monto *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={gastoEditando.monto}
                    onChange={(e) => setGastoEditando(prev => ({ ...prev, monto: e.target.value }))}
                    required
                    className="form-input"
                    placeholder="0.00"
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-tags"></i> Categoría
                  </label>
                  <select
                    value={gastoEditando.categoria || ''}
                    onChange={(e) => setGastoEditando(prev => ({ ...prev, categoria: e.target.value }))}
                    className="form-select"
                  >
                    <option value="">Seleccionar categoría</option>
                    <option value="comida">Comida</option>
                    <option value="transporte">Transporte</option>
                    <option value="entretenimiento">Entretenimiento</option>
                    <option value="servicios">Servicios</option>
                    <option value="compras">Compras</option>
                    <option value="otros">Otros</option>
                  </select>
                </div>
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-calendar-alt"></i> Fecha del Gasto
                </label>
                <input
                  type="date"
                  value={gastoEditando.fecha_gasto || ''}
                  onChange={(e) => setGastoEditando(prev => ({ ...prev, fecha_gasto: e.target.value }))}
                  className="form-input"
                />
              </div>
              
              <div className="modal__actions">
                <button
                  type="submit"
                  className="btn btn--primary"
                >
                  <i className="fas fa-save"></i> Guardar Cambios
                </button>
                <button
                  type="button"
                  onClick={cerrarModal}
                  className="btn btn--secondary"
                >
                  <i className="fas fa-times"></i> Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminGastos;