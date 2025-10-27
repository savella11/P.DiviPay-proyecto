import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';

const AdminGrupos = () => {
  const navigate = useNavigate();
  const { esAdmin } = useAuth();
  
  const [grupos, setGrupos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({
    busqueda: '',
    activo: '',
    creador: ''
  });
  const [paginacion, setPaginacion] = useState({
    pagina: 1,
    porPagina: 20,
    total: 0,
    paginas: 0
  });
  const [grupoEditando, setGrupoEditando] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);

  const cargarGrupos = useCallback(async () => {
    try {
      setCargando(true);
      const params = {
        pagina: paginacion.pagina,
        por_pagina: paginacion.porPagina,
        ...filtros
      };
      
      const response = await adminService.obtenerGruposAdmin(params);
      setGrupos(response.data.grupos);
      setPaginacion(prev => ({
        ...prev,
        total: response.data.total,
        paginas: response.data.paginas
      }));
    } catch (error) {
      setError('Error al cargar grupos');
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
    cargarGrupos();
  }, [esAdmin, navigate, cargarGrupos]);

  const manejarFiltroChange = (campo, valor) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
    setPaginacion(prev => ({ ...prev, pagina: 1 }));
  };

  const abrirModalEdicion = (grupo = null) => {
    setGrupoEditando(grupo || {
      nombre: '',
      descripcion: '',
      activo: true
    });
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setGrupoEditando(null);
  };

  const guardarGrupo = async (e) => {
    e.preventDefault();
    try {
      if (grupoEditando.id) {
        await adminService.actualizarGrupoAdmin(grupoEditando.id, grupoEditando);
      }
      cargarGrupos();
      cerrarModal();
    } catch (error) {
      setError('Error al guardar grupo');
      console.error('Error:', error);
    }
  };

  const eliminarGrupo = async (grupoId) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este grupo? Esta acción no se puede deshacer.')) {
      try {
        await adminService.eliminarGrupoAdmin(grupoId);
        cargarGrupos();
      } catch (error) {
        setError('Error al eliminar grupo');
        console.error('Error:', error);
      }
    }
  };

  const cambiarPagina = (nuevaPagina) => {
    setPaginacion(prev => ({ ...prev, pagina: nuevaPagina }));
  };

  if (cargando) {
    return (
      <div className="page-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p className="loading-text">Cargando grupos...</p>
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
        <div className="admin-filters-grid">
          <div className="form-group">
            <label className="form-label">
              Buscar Grupo
            </label>
            <input
              type="text"
              value={filtros.busqueda}
              onChange={(e) => manejarFiltroChange('busqueda', e.target.value)}
              placeholder="Nombre del grupo, descripción..."
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Estado del Grupo
            </label>
            <select
              value={filtros.activo}
              onChange={(e) => manejarFiltroChange('activo', e.target.value)}
              className="form-select"
            >
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              Creador del Grupo
            </label>
            <input
              type="text"
              value={filtros.creador}
              onChange={(e) => manejarFiltroChange('creador', e.target.value)}
              placeholder="Nombre del creador..."
              className="form-input"
            />
          </div>
        </div>
      </div>

      {/* Tabla de grupos */}
      <div className="admin-section">
        <div className="admin-table-header">
          <h3 className="admin-section-title">
            <i className="fas fa-folder"></i> Lista de Grupos ({paginacion.total})
          </h3>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead className="admin-table__head">
              <tr>
                <th className="admin-table__header">Grupo</th>
                <th className="admin-table__header">Creador</th>
                <th className="admin-table__header">Actividad</th>
                <th className="admin-table__header">Estado</th>
                <th className="admin-table__header">Creación</th>
                <th className="admin-table__header admin-table__header--actions">Acciones</th>
              </tr>
            </thead>
            <tbody className="admin-table__body">
              {grupos.map((grupo) => (
                <tr key={grupo.id} className="admin-table__row">
                  <td className="admin-table__cell">
                    <div className="group-info">
                      <div className="group-info__name">
                        <i className="fas fa-building"></i> {grupo.nombre}
                      </div>
                      <div className="group-info__description">
                        {grupo.descripcion || <><i className="fas fa-file-alt"></i> Sin descripción</>}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="creator-info">
                      <div className="creator-info__name">
                        <i className="fas fa-user"></i> {grupo.creador_info?.primer_nombre} {grupo.creador_info?.primer_apellido}
                      </div>
                      <div className="creator-info__email">
                        <i className="fas fa-envelope"></i> {grupo.creador_info?.correo}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="activity-info">
                      <div className="activity-info__members">
                        <i className="fas fa-users"></i> {grupo.total_miembros || 0} miembros
                      </div>
                      <div className="activity-info__expenses">
                        <i className="fas fa-dollar-sign"></i> {grupo.gastos_count || 0} gastos
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <span className={`admin-badge admin-badge--sm ${
                      grupo.activo 
                        ? 'admin-badge--success' 
                        : 'admin-badge--error'
                    }`}>
                      {grupo.activo ? <><i className="fas fa-check-circle"></i> Activo</> : <><i className="fas fa-times-circle"></i> Inactivo</>}
                    </span>
                  </td>
                  <td className="admin-table__cell">
                    <div className="date-info">
                      <i className="fas fa-calendar-alt"></i> {new Date(grupo.fecha_creacion).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </div>
                  </td>
                  <td className="admin-table__cell admin-table__cell--actions">
                    <div className="table-actions">
                      <button
                        onClick={() => navigate(`/grupos/${grupo.id}`)}
                        className="btn btn--sm btn--info"
                        title="Ver detalles del grupo"
                      >
                        <i className="fas fa-eye"></i> Ver
                      </button>
                      <button
                        onClick={() => abrirModalEdicion(grupo)}
                        className="btn btn--sm btn--primary"
                        title="Editar grupo"
                      >
                        <i className="fas fa-edit"></i> Editar
                      </button>
                      <button
                        onClick={() => eliminarGrupo(grupo.id)}
                        className="btn btn--sm btn--error"
                        title="Eliminar grupo"
                      >
                        <i className="fas fa-trash"></i> Eliminar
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
              {paginacion.total} grupos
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
                {grupoEditando.id ? <><i className="fas fa-edit"></i> Editar Grupo</> : <><i className="fas fa-building"></i> Crear Grupo</>}
              </h3>
              <button 
                onClick={cerrarModal}
                className="modal__close"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={guardarGrupo} className="modal__content">
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-building"></i> Nombre del Grupo *
                </label>
                <input
                  type="text"
                  value={grupoEditando.nombre}
                  onChange={(e) => setGrupoEditando(prev => ({ ...prev, nombre: e.target.value }))}
                  required
                  className="form-input"
                  placeholder="Ingresa un nombre descriptivo para el grupo"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-file-alt"></i> Descripción del Grupo
                </label>
                <textarea
                  value={grupoEditando.descripcion || ''}
                  onChange={(e) => setGrupoEditando(prev => ({ ...prev, descripcion: e.target.value }))}
                  rows={4}
                  className="form-textarea"
                  placeholder="Describe el propósito y objetivos del grupo..."
                />
              </div>
              
              <div className="form-checkboxes">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={grupoEditando.activo}
                    onChange={(e) => setGrupoEditando(prev => ({ ...prev, activo: e.target.checked }))}
                    className="form-checkbox__input"
                  />
                  <span className="form-checkbox__label">
                    <i className="fas fa-check-circle"></i> Grupo Activo
                  </span>
                  <span className="form-checkbox__help">
                    Los grupos activos permiten la creación de nuevos gastos
                  </span>
                </label>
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

export default AdminGrupos;