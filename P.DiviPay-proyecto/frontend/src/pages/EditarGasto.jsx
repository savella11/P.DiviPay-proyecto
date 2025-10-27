import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gastosService, gruposService } from '../services/api';

const EditarGasto = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  
  const [gasto, setGasto] = useState(null);
  const [miembrosGrupo, setMiembrosGrupo] = useState([]);
  const [datosFormulario, setDatosFormulario] = useState({
    descripcion: '',
    monto: '',
    categoria: '',
    fecha_gasto: '',
    participantes: []
  });
  
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);

  const categorias = [
    'Alimentación', 'Transporte', 'Alojamiento', 'Entretenimiento',
    'Compras', 'Servicios', 'Salud', 'Educación', 'Viajes', 'Otro'
  ];

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      const [gastoRes] = await Promise.all([
        gastosService.obtenerGasto(id),
        gastosService.obtenerGasto(id) // Contiene participantes en la respuesta
      ]);

      const gastoData = gastoRes.data.gasto;
      const participantesData = gastoRes.data.participantes;
      
      setGasto(gastoData);
      
      // Verificar que el usuario sea quien pagó el gasto
      if (gastoData.pagado_por_id !== usuario.id) {
        setError('No tienes permisos para editar este gasto');
        return;
      }

      // Cargar miembros del grupo
      const grupoRes = await gruposService.obtenerGrupo(gastoData.grupo_id);
      setMiembrosGrupo(grupoRes.data.grupo.miembros);
      
      // Configurar formulario
      setDatosFormulario({
        descripcion: gastoData.descripcion,
        monto: gastoData.monto.toString(),
        categoria: gastoData.categoria || '',
        fecha_gasto: gastoData.fecha_gasto,
        participantes: participantesData.map(p => ({
          usuario_id: p.usuario_id,
          porcentaje: p.porcentaje,
          nombre: p.usuario_nombre
        }))
      });
      
    } catch (error) {
      setError('Error al cargar datos del gasto');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  }, [id, usuario.id]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setDatosFormulario(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const manejarCambioParticipante = (index, porcentaje) => {
    const participantesActualizados = [...datosFormulario.participantes];
    participantesActualizados[index].porcentaje = parseFloat(porcentaje) || 0;
    
    setDatosFormulario(prev => ({
      ...prev,
      participantes: participantesActualizados
    }));
  };

  const agregarParticipante = (miembro) => {
    if (datosFormulario.participantes.find(p => p.usuario_id === miembro.id)) {
      return; // Ya está agregado
    }

    setDatosFormulario(prev => ({
      ...prev,
      participantes: [
        ...prev.participantes,
        {
          usuario_id: miembro.id,
          porcentaje: 0,
          nombre: `${miembro.nombre} ${miembro.apellido}`
        }
      ]
    }));
  };

  const removerParticipante = (index) => {
    const participantesActualizados = datosFormulario.participantes.filter((_, i) => i !== index);
    setDatosFormulario(prev => ({
      ...prev,
      participantes: participantesActualizados
    }));
  };

  const distribuirEquitativamente = () => {
    const totalParticipantes = datosFormulario.participantes.length;
    if (totalParticipantes === 0) return;

    const porcentajePorPersona = (100 / totalParticipantes).toFixed(2);
    const participantesActualizados = datosFormulario.participantes.map(p => ({
      ...p,
      porcentaje: parseFloat(porcentajePorPersona)
    }));

    setDatosFormulario(prev => ({
      ...prev,
      participantes: participantesActualizados
    }));
  };

  const validarFormulario = () => {
    if (!datosFormulario.descripcion.trim()) {
      setError('La descripción es requerida');
      return false;
    }

    if (!datosFormulario.monto || parseFloat(datosFormulario.monto) <= 0) {
      setError('El monto debe ser mayor a 0');
      return false;
    }

    if (datosFormulario.participantes.length === 0) {
      setError('Debe haber al menos un participante');
      return false;
    }

    const totalPorcentaje = datosFormulario.participantes.reduce((sum, p) => sum + p.porcentaje, 0);
    if (Math.abs(totalPorcentaje - 100) > 0.01) {
      setError(`La suma de porcentajes debe ser 100%. Actual: ${totalPorcentaje.toFixed(2)}%`);
      return false;
    }

    return true;
  };

  const manejarActualizar = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!validarFormulario()) {
      return;
    }

    setGuardando(true);

    try {
      const datosActualizacion = {
        descripcion: datosFormulario.descripcion.trim(),
        monto: parseFloat(datosFormulario.monto),
        categoria: datosFormulario.categoria,
        fecha_gasto: datosFormulario.fecha_gasto,
        participantes: datosFormulario.participantes.map(p => ({
          usuario_id: p.usuario_id,
          porcentaje: p.porcentaje
        }))
      };

      await gastosService.actualizarGasto(id, datosActualizacion);
      setMensaje('Gasto actualizado exitosamente');
      
    } catch (error) {
      setError(error.response?.data?.error || 'Error al actualizar gasto');
    } finally {
      setGuardando(false);
    }
  };

  const manejarEliminar = async () => {
    try {
      await gastosService.eliminarGasto(id);
      navigate(`/grupos/${gasto.grupo_id}`, {
        state: { mensaje: 'Gasto eliminado exitosamente' }
      });
    } catch (error) {
      setError(error.response?.data?.error || 'Error al eliminar gasto');
      setMostrarConfirmacion(false);
    }
  };

  if (cargando) {
    return (
      <div className="page-container">
        <div className="loading-container">
          <div className="loading-spinner">
            <i className="fas fa-spinner fa-spin"></i>
          </div>
          <p>Cargando información del gasto...</p>
        </div>
      </div>
    );
  }

  if (!gasto) {
    return (
      <div className="page-container">
        <div className="error-container">
          <div className="error-icon">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <h3 className="error-title">Gasto no encontrado</h3>
          <p className="error-message">El gasto que buscas no existe o no tienes permisos para editarlo.</p>
          <div className="error-actions">
            <Link to="/gastos" className="btn btn--primary">
              <i className="fas fa-arrow-left"></i>
              Volver a Gastos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalPorcentaje = datosFormulario.participantes.reduce((sum, p) => sum + p.porcentaje, 0);
  const miembrosDisponibles = miembrosGrupo.filter(m => 
    !datosFormulario.participantes.find(p => p.usuario_id === m.id)
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-receipt"></i>
            Editar Gasto
          </h1>
          <p className="page-subtitle">
            Modifica los detalles del gasto y ajusta la distribución entre participantes
          </p>
        </div>
        <div className="page-actions">
          <Link to={`/gastos/${id}`} className="btn btn--outline btn--secondary">
            <i className="fas fa-arrow-left"></i>
            Volver al Gasto
          </Link>
          <Link to={`/grupos/${gasto.grupo_id}`} className="btn btn--outline btn--primary">
            <i className="fas fa-user-friends"></i>
            Ver Grupo
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert--error">
          <i className="fas fa-exclamation-circle alert__icon"></i>
          <div className="alert__content">
            <div className="alert__message">{error}</div>
          </div>
        </div>
      )}

      {mensaje && (
        <div className="alert alert--success">
          <i className="fas fa-check-circle alert__icon"></i>
          <div className="alert__content">
            <div className="alert__message">{mensaje}</div>
          </div>
        </div>
      )}

      <form onSubmit={manejarActualizar} className="form-container">
        {/* Información básica */}
        <div className="profile-form-card hoverable">
          <div className="profile-form-card__header profile-form-card__header--enhanced">
            <div className="profile-form-card__icon profile-form-card__icon--gradient">
              <i className="fas fa-file-invoice-dollar"></i>
            </div>
            <div className="profile-form-card__title">
              <h3>Información del Gasto</h3>
              <p>Modifica los detalles básicos del gasto <strong>"${datosFormulario.descripcion}"</strong></p>
            </div>
            <div className="profile-form-card__badge">
              <span className="badge badge--info">
                <i className="fas fa-money-bill-wave"></i>
                ${Number(datosFormulario.monto || 0).toLocaleString()} COP
              </span>
            </div>
          </div>
          
          <div className="profile-form-card__body profile-form-card__body--enhanced">
            <div className="form-grid form-grid--enhanced">
              <div className="form-group form-group--highlighted">
                <label className="form-label form-label--enhanced">
                  <i className="fas fa-file-alt"></i>
                  Descripción del Gasto *
                </label>
                <div className="form-input-wrapper">
                  <input
                    type="text"
                    name="descripcion"
                    className="form-input form-input--primary clickable"
                    value={datosFormulario.descripcion}
                    onChange={manejarCambio}
                    placeholder="Ej: Cena en restaurante, Supermercado, Gasolina..."
                    required
                  />
                </div>
                <div className="form-help">
                  <i className="fas fa-info-circle"></i>
                  Describe claramente el gasto para que todos los participantes entiendan
                </div>
              </div>

              <div className="form-grid form-grid--2">
                <div className="form-group form-group--money">
                  <label className="form-label">
                    <i className="fas fa-money-bill-alt"></i>
                    Monto Total *
                  </label>
                  <div className="form-input-wrapper">
                    <span className="form-input-prefix">$</span>
                    <input
                      type="number"
                      name="monto"
                      className="form-input form-input--money"
                      value={datosFormulario.monto}
                      onChange={manejarCambio}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      required
                    />
                    <span className="form-input-suffix">COP</span>
                  </div>
                  <div className="form-help">
                    <i className="fas fa-calculator"></i>
                    Monto total del gasto en pesos colombianos
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-tags"></i>
                    Categoría
                  </label>
                  <select
                    name="categoria"
                    className="form-select form-select--enhanced"
                    value={datosFormulario.categoria}
                    onChange={manejarCambio}
                  >
                    <option value="">Seleccionar categoría</option>
                    {categorias.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <div className="form-help">
                    <i className="fas fa-list-alt"></i>
                    Opcional: Categoriza tu gasto para mejor organización
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-calendar-alt"></i>
                  Fecha del Gasto
                </label>
                <input
                  type="date"
                  name="fecha_gasto"
                  className="form-input form-input--date"
                  value={datosFormulario.fecha_gasto}
                  onChange={manejarCambio}
                />
                <div className="form-help">
                  <i className="fas fa-clock"></i>
                  Fecha en que se realizó el gasto
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Participantes */}
        <div className="profile-form-card profile-form-card--participants hoverable">
          <div className="profile-form-card__header profile-form-card__header--enhanced">
            <div className="profile-form-card__icon profile-form-card__icon--gradient">
              <i className="fas fa-user-friends"></i>
            </div>
            <div className="profile-form-card__title">
              <h3>Distribución del Gasto</h3>
              <p>Ajusta cómo se divide el gasto entre <strong>{datosFormulario.participantes.length} participantes</strong></p>
            </div>
            <div className="profile-form-card__badge">
              <span className="badge badge--success">
                <i className="fas fa-users"></i>
                {datosFormulario.participantes.length} Personas
              </span>
            </div>
          </div>
          
          <div className="profile-form-card__actions profile-form-card__actions--enhanced">
            <button type="button" onClick={distribuirEquitativamente} className="btn btn--success btn--sm btn--gradient clickable">
              <i className="fas fa-balance-scale"></i>
              Distribuir Equitativamente
            </button>
            <div className="distribution-info">
              <span className="distribution-info__text">
                Cada persona pagaría: <strong>${((datosFormulario.monto || 0) / datosFormulario.participantes.length).toFixed(0)}</strong>
              </span>
            </div>
          </div>
          
          <div className="profile-form-card__body">

            <div className="participants-list participants-list--enhanced">
              {datosFormulario.participantes.map((participante, index) => (
                <div key={participante.usuario_id} className="participant-item participant-item--enhanced">
                  <div className="participant-item__avatar">
                    <div className="participant-avatar">
                      <i className="fas fa-user"></i>
                    </div>
                  </div>
                  <div className="participant-item__info">
                    <div className="participant-item__name">
                      <strong>{participante.nombre}</strong>
                    </div>
                    <div className="participant-item__role">
                      Participante del gasto
                    </div>
                  </div>
                  <div className="participant-item__controls">
                    <div className="participant-control">
                      <label className="participant-control__label">Porcentaje</label>
                      <div className="participant-control__input">
                        <input
                          type="number"
                          className="form-input form-input--percentage"
                          value={participante.porcentaje}
                          onChange={(e) => manejarCambioParticipante(index, e.target.value)}
                          placeholder="0"
                          step="0.01"
                          min="0"
                          max="100"
                        />
                        <span className="percentage-symbol">%</span>
                      </div>
                    </div>
                    <div className="participant-item__amount participant-item__amount--enhanced">
                      <div className="amount-label">Debe pagar</div>
                      <div className="amount-value">
                        ${((parseFloat(datosFormulario.monto) || 0) * participante.porcentaje / 100).toFixed(2)}
                      </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => removerParticipante(index)}
                      className="btn btn--danger btn--sm btn--round"
                      title="Remover participante"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {miembrosDisponibles.length > 0 && (
              <div className="add-participants">
                <h4 className="add-participants__title">
                  <i className="fas fa-user-plus"></i>
                  Agregar Participantes
                </h4>
                <div className="add-participants__list">
                  {miembrosDisponibles.map(miembro => (
                    <button
                      key={miembro.id}
                      type="button"
                      onClick={() => agregarParticipante(miembro)}
                      className="btn btn--success btn--sm"
                    >
                      <i className="fas fa-plus"></i>
                      {miembro.nombre} {miembro.apellido}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`percentage-summary percentage-summary--enhanced ${totalPorcentaje === 100 ? 'percentage-summary--valid' : 'percentage-summary--invalid'}`}>
              <div className="percentage-summary__icon">
                <i className={`fas ${totalPorcentaje === 100 ? 'fa-check-circle' : 'fa-exclamation-triangle'}`}></i>
              </div>
              <div className="percentage-summary__content">
                <div className="percentage-summary__title">
                  Distribución Total: {totalPorcentaje.toFixed(2)}%
                </div>
                <div className="percentage-summary__status">
                  {totalPorcentaje === 100 ? '¡Perfecto! La distribución está completa' : 'Ajusta los porcentajes para llegar al 100%'}
                </div>
              </div>
              <div className="percentage-summary__progress">
                <div 
                  className="percentage-progress-bar"
                  style={{ width: `${Math.min(totalPorcentaje, 100)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions form-actions--enhanced">
          <div className="form-progress">
            <div className="form-progress__bar">
              <div 
                className="form-progress__fill" 
                style={{width: totalPorcentaje === 100 ? '100%' : `${totalPorcentaje}%`}}
              ></div>
            </div>
            <div className="form-progress__text">
              {totalPorcentaje === 100 
                ? '✅ Distribución completa - Listo para guardar' 
                : `⚠️ Distribución incompleta: ${totalPorcentaje}% del total`
              }
            </div>
          </div>
          
          <div className="form-buttons">
            <button 
              type="submit" 
              disabled={guardando || totalPorcentaje !== 100}
              className="btn btn--gradient btn--lg btn--enhanced"
            >
              {guardando ? (
                <div className="spinner"></div>
              ) : (
                <i className="fas fa-save"></i>
              )}
              {guardando ? 'Guardando cambios...' : 'Actualizar Gasto'}
            </button>
            
            <button 
              type="button" 
              onClick={() => navigate(`/gastos/${id}`)}
              className="btn btn--outline btn--secondary btn--lg btn--enhanced"
            >
              <i className="fas fa-arrow-left"></i>
              Volver al Detalle
            </button>
          </div>
        </div>
      </form>

      {/* Sección peligrosa */}
      <div className="danger-zone">
        <div className="danger-zone__header">
          <div className="danger-zone__icon">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <div className="danger-zone__title">
            <h3>Zona Peligrosa</h3>
            <p>Las siguientes acciones son irreversibles. Úsalas con precaución.</p>
          </div>
        </div>
        
        <div className="danger-zone__content">
          <p>Eliminar este gasto eliminará también todos los pagos asociados.</p>
          
          <button 
            onClick={() => setMostrarConfirmacion(true)}
            className="btn btn--danger"
          >
            <i className="fas fa-trash-alt"></i>
            Eliminar Gasto
          </button>
        </div>
        
        {mostrarConfirmacion && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal__header">
                <h3 className="modal__title">
                  <i className="fas fa-exclamation-triangle"></i>
                  Confirmar Eliminación
                </h3>
              </div>
              <div className="modal__body">
                <p><strong>¿Eliminar gasto "{gasto.descripcion}"?</strong></p>
                <p>Esta acción no se puede deshacer. Se eliminarán todos los pagos asociados.</p>
              </div>
              <div className="modal__footer">
                <button 
                  onClick={manejarEliminar}
                  className="btn btn--danger"
                >
                  <i className="fas fa-trash-alt"></i>
                  Sí, Eliminar
                </button>
                <button 
                  onClick={() => setMostrarConfirmacion(false)}
                  className="btn btn--outline btn--secondary"
                >
                  <i className="fas fa-times"></i>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditarGasto;