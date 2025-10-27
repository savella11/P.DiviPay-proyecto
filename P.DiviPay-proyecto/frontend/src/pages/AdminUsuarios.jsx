import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';

const AdminUsuarios = () => {
  const navigate = useNavigate();
  const { esAdmin } = useAuth();
  
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({
    busqueda: '',
    verificado: '',
    rol: '',
    activo: ''
  });
  const [paginacion, setPaginacion] = useState({
    pagina: 1,
    porPagina: 20,
    total: 0,
    paginas: 0
  });
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);

  const cargarUsuarios = useCallback(async () => {
    try {
      setCargando(true);
      const params = {
        pagina: paginacion.pagina,
        por_pagina: paginacion.porPagina,
        ...filtros
      };
      
      const response = await adminService.obtenerUsuarios(params);
      setUsuarios(response.data.usuarios);
      setPaginacion(prev => ({
        ...prev,
        total: response.data.total,
        paginas: response.data.paginas
      }));
    } catch (error) {
      setError('Error al cargar usuarios');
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
    cargarUsuarios();
  }, [esAdmin, navigate, cargarUsuarios]);

  const manejarFiltroChange = (campo, valor) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
    setPaginacion(prev => ({ ...prev, pagina: 1 }));
  };

  const abrirModalEdicion = (usuario = null) => {
    setUsuarioEditando(usuario || {
      primer_nombre: '',
      segundo_nombre: '',
      primer_apellido: '',
      segundo_apellido: '',
      correo: '',
      telefono: '',
      rol: 'usuario',
      verificado: false,
      activo: true
    });
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setUsuarioEditando(null);
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();
    try {
      if (usuarioEditando.id) {
        await adminService.actualizarUsuario(usuarioEditando.id, usuarioEditando);
      }
      cargarUsuarios();
      cerrarModal();
    } catch (error) {
      setError('Error al guardar usuario');
      console.error('Error:', error);
    }
  };

  const eliminarUsuario = async (usuarioId) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
      try {
        await adminService.eliminarUsuario(usuarioId);
        cargarUsuarios();
      } catch (error) {
        setError('Error al eliminar usuario');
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
          <p className="loading-text">Cargando usuarios...</p>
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
              Buscar Usuario
            </label>
            <input
              type="text"
              value={filtros.busqueda}
              onChange={(e) => manejarFiltroChange('busqueda', e.target.value)}
              placeholder="Nombre, correo, documento..."
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Estado de Verificación
            </label>
            <select
              value={filtros.verificado}
              onChange={(e) => manejarFiltroChange('verificado', e.target.value)}
              className="form-select"
            >
              <option value="">Todos</option>
              <option value="true">Verificados</option>
              <option value="false">No verificados</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              Rol de Usuario
            </label>
            <select
              value={filtros.rol}
              onChange={(e) => manejarFiltroChange('rol', e.target.value)}
              className="form-select"
            >
              <option value="">Todos los roles</option>
              <option value="admin">Administrador</option>
              <option value="usuario">Usuario</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              Estado de Cuenta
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
        </div>
      </div>

      {/* Tabla de usuarios */}
      <div className="admin-section">
        <div className="admin-table-header">
          <h3 className="admin-section-title">
            <i className="fas fa-clipboard-list"></i> Lista de Usuarios ({paginacion.total})
          </h3>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead className="admin-table__head">
              <tr>
                <th className="admin-table__header">Usuario</th>
                <th className="admin-table__header">Contacto</th>
                <th className="admin-table__header">Rol</th>
                <th className="admin-table__header">Estado</th>
                <th className="admin-table__header">Registro</th>
                <th className="admin-table__header admin-table__header--actions">Acciones</th>
              </tr>
            </thead>
            <tbody className="admin-table__body">
              {usuarios.map((usuario) => (
                <tr key={usuario.id} className="admin-table__row">
                  <td className="admin-table__cell">
                    <div className="user-info">
                      <div className="user-info__name">
                        {usuario.primer_nombre} {usuario.primer_apellido}
                      </div>
                      <div className="user-info__document">
                        <i className="fas fa-id-card"></i> {usuario.numero_documento}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="contact-info">
                      <div className="contact-info__email">
                        <i className="fas fa-envelope"></i> {usuario.correo}
                      </div>
                      <div className="contact-info__phone">
                        <i className="fas fa-phone"></i> {usuario.telefono}
                      </div>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <span className={`admin-badge ${
                      usuario.rol === 'admin' 
                        ? 'admin-badge--admin' 
                        : 'admin-badge--user'
                    }`}>
                      {usuario.rol === 'admin' ? <><i className="fas fa-shield-alt"></i> Administrador</> : <><i className="fas fa-user"></i> Usuario</>}
                    </span>
                  </td>
                  <td className="admin-table__cell">
                    <div className="status-badges">
                      <span className={`admin-badge admin-badge--sm ${
                        usuario.activo 
                          ? 'admin-badge--success' 
                          : 'admin-badge--error'
                      }`}>
                        {usuario.activo ? <><i className="fas fa-circle" style={{color: 'green'}}></i> Activo</> : <><i className="fas fa-circle" style={{color: 'red'}}></i> Inactivo</>}
                      </span>
                      <span className={`admin-badge admin-badge--sm ${
                        usuario.verificado 
                          ? 'admin-badge--success' 
                          : 'admin-badge--warning'
                      }`}>
                        {usuario.verificado ? <><i className="fas fa-check-circle"></i> Verificado</> : <><i className="fas fa-clock"></i> Pendiente</>}
                      </span>
                    </div>
                  </td>
                  <td className="admin-table__cell">
                    <div className="date-info">
                      <i className="fas fa-calendar-alt"></i> {new Date(usuario.fecha_creacion).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </div>
                  </td>
                  <td className="admin-table__cell admin-table__cell--actions">
                    <div className="table-actions">
                      <button
                        onClick={() => abrirModalEdicion(usuario)}
                        className="btn btn--sm btn--primary"
                        title="Editar usuario"
                      >
                        <i className="fas fa-edit"></i> Editar
                      </button>
                      <button
                        onClick={() => eliminarUsuario(usuario.id)}
                        className="btn btn--sm btn--error"
                        title="Eliminar usuario"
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
              {paginacion.total} usuarios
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
                {usuarioEditando.id ? <><i className="fas fa-edit"></i> Editar Usuario</> : <><i className="fas fa-plus"></i> Crear Usuario</>}
              </h3>
              <button 
                onClick={cerrarModal}
                className="modal__close"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={guardarUsuario} className="modal__content">
              <div className="form-grid form-grid--2">
                <div className="form-group">
                  <label className="form-label">
                    Primer Nombre *
                  </label>
                  <input
                    type="text"
                    value={usuarioEditando.primer_nombre}
                    onChange={(e) => setUsuarioEditando(prev => ({ ...prev, primer_nombre: e.target.value }))}
                    required
                    className="form-input"
                    placeholder="Ingresa el primer nombre"
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Primer Apellido *
                  </label>
                  <input
                    type="text"
                    value={usuarioEditando.primer_apellido}
                    onChange={(e) => setUsuarioEditando(prev => ({ ...prev, primer_apellido: e.target.value }))}
                    required
                    className="form-input"
                    placeholder="Ingresa el primer apellido"
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-envelope"></i> Correo Electrónico *
                </label>
                <input
                  type="email"
                  value={usuarioEditando.correo}
                  onChange={(e) => setUsuarioEditando(prev => ({ ...prev, correo: e.target.value }))}
                  required
                  className="form-input"
                  placeholder="usuario@ejemplo.com"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-phone"></i> Teléfono *
                </label>
                <input
                  type="tel"
                  value={usuarioEditando.telefono}
                  onChange={(e) => setUsuarioEditando(prev => ({ ...prev, telefono: e.target.value }))}
                  required
                  className="form-input"
                  placeholder="+57 300 123 4567"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-shield-alt"></i> Rol de Usuario
                </label>
                <select
                  value={usuarioEditando.rol}
                  onChange={(e) => setUsuarioEditando(prev => ({ ...prev, rol: e.target.value }))}
                  className="form-select"
                >
                  <option value="usuario">Usuario Regular</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              
              <div className="form-checkboxes">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={usuarioEditando.verificado}
                    onChange={(e) => setUsuarioEditando(prev => ({ ...prev, verificado: e.target.checked }))}
                    className="form-checkbox__input"
                  />
                  <span className="form-checkbox__label">
                    <i className="fas fa-check-circle"></i> Usuario Verificado
                  </span>
                  <span className="form-checkbox__help">
                    El usuario ha confirmado su correo electrónico
                  </span>
                </label>
                
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={usuarioEditando.activo}
                    onChange={(e) => setUsuarioEditando(prev => ({ ...prev, activo: e.target.checked }))}
                    className="form-checkbox__input"
                  />
                  <span className="form-checkbox__label">
                    <i className="fas fa-circle" style={{color: 'green'}}></i> Cuenta Activa
                  </span>
                  <span className="form-checkbox__help">
                    El usuario puede acceder al sistema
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

export default AdminUsuarios;