import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';

const AdminInvitaciones = () => {
  const navigate = useNavigate();
  const { esAdmin } = useAuth();
  
  const [invitaciones, setInvitaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({
    usado: '',
    grupo: '',
    correo: ''
  });
  const [paginacion, setPaginacion] = useState({
    pagina: 1,
    porPagina: 20,
    total: 0,
    paginas: 0
  });

  const cargarInvitaciones = useCallback(async () => {
    try {
      setCargando(true);
      const params = {
        pagina: paginacion.pagina,
        por_pagina: paginacion.porPagina,
        ...filtros
      };
      
      const response = await adminService.obtenerInvitacionesAdmin(params);
      setInvitaciones(response.data.invitaciones);
      setPaginacion(prev => ({
        ...prev,
        total: response.data.total,
        paginas: response.data.paginas
      }));
    } catch (error) {
      setError('Error al cargar invitaciones');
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
    cargarInvitaciones();
  }, [esAdmin, navigate, cargarInvitaciones]);

  const manejarFiltroChange = (campo, valor) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
    setPaginacion(prev => ({ ...prev, pagina: 1 }));
  };

  const eliminarInvitacion = async (invitacionId) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta invitación?')) {
      try {
        await adminService.eliminarInvitacionAdmin(invitacionId);
        cargarInvitaciones();
      } catch (error) {
        setError('Error al eliminar invitación');
        console.error('Error:', error);
      }
    }
  };

  const cambiarPagina = (nuevaPagina) => {
    setPaginacion(prev => ({ ...prev, pagina: nuevaPagina }));
  };

  const getEstadoTexto = (usado, esValida) => {
    if (usado) {
      return 'Utilizada';
    } else if (!esValida) {
      return 'Expirada';
    } else {
      return 'Pendiente';
    }
  };

  if (cargando) {
    return (
      <div className="page-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p className="loading-text">Cargando invitaciones...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div className="admin-header__main">
          <h1 className="admin-title">
            <i className="fas fa-envelope"></i> Gestión de Invitaciones
          </h1>
          <p className="admin-subtitle">
            Administra todas las invitaciones del sistema DiviPay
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
              Estado de la Invitación
            </label>
            <select
              value={filtros.usado}
              onChange={(e) => manejarFiltroChange('usado', e.target.value)}
              className="form-select"
            >
              <option value="">Todas las invitaciones</option>
              <option value="false">Pendientes</option>
              <option value="true">Utilizadas</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              Buscar Grupo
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
              Buscar Correo
            </label>
            <input
              type="email"
              value={filtros.correo}
              onChange={(e) => manejarFiltroChange('correo', e.target.value)}
              placeholder="Correo del invitado..."
              className="form-input"
            />
          </div>
        </div>
      </div>

      {/* Tabla de invitaciones */}
      <div className="admin-section">
        <div className="admin-table-header">
          <h3 className="admin-section-title">
            <i className="fas fa-chart-line"></i> Lista de Invitaciones ({paginacion.total})
          </h3>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead className="admin-table__head">
              <tr>
                <th className="admin-table__header">Invitado</th>
                <th className="admin-table__header">Grupo</th>
                <th className="admin-table__header">Enviado Por</th>
                <th className="admin-table__header">Estado</th>
                <th className="admin-table__header">Código</th>
                <th className="admin-table__header">Fechas</th>
                <th className="admin-table__header admin-table__header--actions">Acciones</th>
              </tr>
            </thead>
            <tbody className="admin-table__body">
              {invitaciones.map((invitacion) => (
                <tr key={invitacion.id} className="admin-table__row">
                  <td className="admin-table__cell">
                    <div className="invite-info">
                      <div className="invite-info__email">
                        <i className="fas fa-envelope"></i> {invitacion.correo}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="group-info">
                      <i className="fas fa-building"></i> {invitacion.grupo_info?.nombre || 'Sin grupo'}
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="sender-info">
                      <div className="sender-info__name">
                        <i className="fas fa-user"></i> {invitacion.enviada_por_info?.primer_nombre} {invitacion.enviada_por_info?.primer_apellido}
                      </div>
                      <div className="sender-info__email">
                        <i className="fas fa-envelope"></i> {invitacion.enviada_por_info?.correo}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <span className={`admin-badge admin-badge--sm ${
                      invitacion.usado ? 'admin-badge--success' :
                      !invitacion.es_valida ? 'admin-badge--error' :
                      'admin-badge--warning'
                    }`}>
                      {invitacion.usado && <i className="fas fa-check-circle"></i>}
                      {!invitacion.usado && invitacion.es_valida && <i className="fas fa-clock"></i>}
                      {!invitacion.usado && !invitacion.es_valida && <i className="fas fa-times-circle"></i>}
                      {' '}{getEstadoTexto(invitacion.usado, invitacion.es_valida)}
                    </span>
                  </td>
                  <td className="admin-table__cell">
                    <div className="code-info">
                      <i className="fas fa-key"></i> {invitacion.codigo}
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="date-info">
                      <div className="date-info__sent">
                        <i className="fas fa-paper-plane"></i> Enviada: {new Date(invitacion.fecha_creacion).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                      <div className="date-info__expires">
                        <i className="fas fa-hourglass-end"></i> Expira: {new Date(invitacion.fecha_expiracion).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell admin-table__cell--actions">
                    <div className="table-actions">
                      {!invitacion.usado && (
                        <button
                          onClick={() => eliminarInvitacion(invitacion.id)}
                          className="btn btn--sm btn--error"
                          title="Cancelar invitación"
                        >
                          <i className="fas fa-ban"></i> Cancelar
                        </button>
                      )}
                      <button
                        onClick={() => navigator.clipboard.writeText(invitacion.codigo)}
                        className="btn btn--sm btn--info"
                        title="Copiar código de invitación"
                      >
                        <i className="fas fa-copy"></i> Copiar Código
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
              {paginacion.total} invitaciones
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

export default AdminInvitaciones;