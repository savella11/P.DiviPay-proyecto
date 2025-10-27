import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { gastosService, gruposService } from '../services/api';

// Función para formatear moneda en pesos colombianos
const formatearMoneda = (cantidad) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(cantidad);
};

const CrearGasto = () => {
  const navigate = useNavigate();
  
  const [grupos, setGrupos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [miembrosGrupo, setMiembrosGrupo] = useState([]);
  
  const [datosFormulario, setDatosFormulario] = useState({
    titulo: '',
    descripcion: '',
    monto_total: '',
    fecha_gasto: new Date().toISOString().split('T')[0],
    categoria: '',
    grupo_id: ''
  });
  
  const [participantes, setParticipantes] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    cargarDatosIniciales();
  }, []);

  useEffect(() => {
    if (datosFormulario.grupo_id) {
      cargarMiembrosGrupo();
    }
  }, [datosFormulario.grupo_id]);

  const cargarDatosIniciales = async () => {
    try {
      const [responseGrupos, responseCategorias] = await Promise.all([
        gruposService.obtenerGrupos(),
        gastosService.obtenerCategorias()
      ]);
      
      setGrupos(responseGrupos.data.grupos);
      setCategorias(responseCategorias.data.categorias);
    } catch (error) {
      setError('Error al cargar datos iniciales');
      console.error('Error:', error);
    }
  };

  const cargarMiembrosGrupo = async () => {
    try {
      const response = await gruposService.obtenerMiembros(datosFormulario.grupo_id);
      setMiembrosGrupo(response.data.miembros);
      
      // Inicializar participantes con todos los miembros al 0%
      const nuevosParticipantes = response.data.miembros.map(miembro => ({
        usuario_id: miembro.id,
        nombre: `${miembro.primer_nombre} ${miembro.primer_apellido}`,
        porcentaje: 0
      }));
      setParticipantes(nuevosParticipantes);
    } catch (error) {
      console.error('Error al cargar miembros del grupo:', error);
      setError('Error al cargar miembros del grupo');
    }
  };

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setDatosFormulario(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const manejarCambioPorcentaje = (usuarioId, porcentaje) => {
    setParticipantes(prev =>
      prev.map(p =>
        p.usuario_id === usuarioId
          ? { ...p, porcentaje: Math.max(0, Math.min(100, parseFloat(porcentaje) || 0)) }
          : p
      )
    );
  };

  const dividirIgual = () => {
    const participantesActivos = participantes.filter(p => p.porcentaje > 0).length;
    if (participantesActivos === 0) return;
    
    const porcentajeIgual = 100 / participantesActivos;
    setParticipantes(prev =>
      prev.map(p =>
        p.porcentaje > 0
          ? { ...p, porcentaje: porcentajeIgual }
          : p
      )
    );
  };

  const incluirTodos = () => {
    const porcentajeIgual = 100 / participantes.length;
    setParticipantes(prev =>
      prev.map(p => ({ ...p, porcentaje: porcentajeIgual }))
    );
  };

  const calcularTotalPorcentaje = () => {
    return participantes.reduce((total, p) => total + p.porcentaje, 0);
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    // Validaciones
    if (!datosFormulario.titulo.trim()) {
      setError('El título es requerido');
      setCargando(false);
      return;
    }

    if (!datosFormulario.monto_total || parseFloat(datosFormulario.monto_total) <= 0) {
      setError('El monto debe ser mayor a 0');
      setCargando(false);
      return;
    }

    if (!datosFormulario.grupo_id) {
      setError('Debe seleccionar un grupo');
      setCargando(false);
      return;
    }

    const participantesConPorcentaje = participantes.filter(p => p.porcentaje > 0);
    if (participantesConPorcentaje.length === 0) {
      setError('Debe haber al menos un participante');
      setCargando(false);
      return;
    }

    const totalPorcentaje = calcularTotalPorcentaje();
    if (Math.abs(totalPorcentaje - 100) > 0.01) {
      setError(`La suma de porcentajes debe ser 100%. Actualmente es ${totalPorcentaje.toFixed(2)}%`);
      setCargando(false);
      return;
    }

    try {
      const datosGasto = {
        ...datosFormulario,
        monto_total: parseFloat(datosFormulario.monto_total),
        participantes: participantesConPorcentaje
      };

      const response = await gastosService.crearGasto(datosGasto);
      
      navigate(`/gastos/${response.data.gasto.id}`, {
        state: { mensaje: 'Gasto registrado exitosamente' }
      });
    } catch (error) {
      setError(error.response?.data?.error || 'Error al crear gasto');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header__main">
          <h1 className="page-title">
            <i className="fas fa-plus-circle"></i>
            Registrar Nuevo Gasto
          </h1>
          <p className="page-subtitle">
            Crea un nuevo gasto y divide los costos entre los miembros del grupo
          </p>
        </div>
        <div className="page-actions">
          <Link to="/gastos" className="btn btn--outline btn--secondary">
            <i className="fas fa-arrow-left"></i>
            Volver a Mis Gastos
          </Link>
        </div>
      </div>

      <div className="page-content">
        <form onSubmit={manejarEnvio} className="create-expense-form">
          <div className="form-card">
            <div className="form-card__header">
              <h2 className="form-card__title">
                <i className="fas fa-info-circle"></i>
                Información del Gasto
              </h2>
              <p className="form-card__description">
                Proporciona los detalles básicos del gasto que deseas registrar
              </p>
            </div>

            <div className="form-card__body">
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-heading"></i>
                  Título del Gasto *
                </label>
                <input
                  type="text"
                  name="titulo"
                  className="form-input"
                  value={datosFormulario.titulo}
                  onChange={manejarCambio}
                  placeholder="Ej: Cena en restaurante, Supermercado, etc."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-align-left"></i>
                  Descripción
                </label>
                <textarea
                  name="descripcion"
                  className="form-textarea"
                  value={datosFormulario.descripcion}
                  onChange={manejarCambio}
                  placeholder="Detalles adicionales del gasto..."
                  rows="3"
                />
              </div>

              <div className="form-grid form-grid--2">
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-file-invoice-dollar"></i>
                    Monto Total *
                  </label>
                  <input
                    type="number"
                    name="monto_total"
                    className="form-input"
                    value={datosFormulario.monto_total}
                    onChange={manejarCambio}
                    placeholder="0"
                    step="1"
                    min="0"
                    required
                  />
                  {datosFormulario.monto_total && (
                    <div className="form-help">
                      Equivale a {formatearMoneda(datosFormulario.monto_total)}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-calendar-alt"></i>
                    Fecha del Gasto
                  </label>
                  <input
                    type="date"
                    name="fecha_gasto"
                    className="form-input"
                    value={datosFormulario.fecha_gasto}
                    onChange={manejarCambio}
                  />
                </div>
              </div>

              <div className="form-grid form-grid--2">
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-users"></i>
                    Grupo *
                  </label>
                  <select
                    name="grupo_id"
                    className="form-select"
                    value={datosFormulario.grupo_id}
                    onChange={manejarCambio}
                    required
                  >
                    <option value="">Seleccionar grupo</option>
                    {grupos.map(grupo => (
                      <option key={grupo.id} value={grupo.id}>
                        {grupo.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-tag"></i>
                    Categoría
                  </label>
                  <select
                    name="categoria"
                    className="form-select"
                    value={datosFormulario.categoria}
                    onChange={manejarCambio}
                  >
                    <option value="">Seleccionar categoría</option>
                    {categorias.map(categoria => (
                      <option key={categoria} value={categoria}>
                        {categoria}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {datosFormulario.grupo_id && participantes.length > 0 && (
            <div className="form-card">
              <div className="form-card__header">
                <h2 className="form-card__title">
                  <i className="fas fa-chart-pie"></i>
                  División del Gasto
                </h2>
                <p className="form-card__description">
                  Especifica qué porcentaje del gasto debe pagar cada miembro del grupo
                </p>
              </div>

              <div className="form-card__body">
                <div className="division-actions">
                  <button 
                    type="button" 
                    onClick={incluirTodos}
                    className="btn btn--outline btn--primary"
                  >
                    <i className="fas fa-users"></i>
                    Incluir Todos Igual
                  </button>
                  <button 
                    type="button" 
                    onClick={dividirIgual}
                    className="btn btn--outline btn--secondary"
                  >
                    <i className="fas fa-calculator"></i>
                    Dividir Igual (Solo Seleccionados)
                  </button>
                </div>

                <div className="division-summary">
                  <div className="division-total">
                    <span className="division-total__label">Total asignado:</span>
                    <span className="division-total__value">{calcularTotalPorcentaje().toFixed(2)}%</span>
                    {Math.abs(calcularTotalPorcentaje() - 100) > 0.01 && (
                      <span className="division-warning">
                        <i className="fas fa-exclamation-triangle"></i> 
                        Debe sumar 100%
                      </span>
                    )}
                  </div>
                </div>

                <div className="participants-list">
                  {participantes.map(participante => (
                    <div key={participante.usuario_id} className="participant-item">
                      <div className="participant-item__info">
                        <div className="participant-item__avatar">
                          <i className="fas fa-user"></i>
                        </div>
                        <div className="participant-item__name">
                          {participante.nombre}
                        </div>
                      </div>
                      
                      <div className="participant-item__controls">
                        <div className="percentage-input">
                          <input
                            type="number"
                            className="form-input form-input--sm"
                            value={participante.porcentaje}
                            onChange={(e) => manejarCambioPorcentaje(participante.usuario_id, e.target.value)}
                            placeholder="0"
                            step="0.01"
                            min="0"
                            max="100"
                          />
                          <span className="percentage-symbol">%</span>
                        </div>
                        
                        {datosFormulario.monto_total && (
                          <div className="participant-amount">
                            {formatearMoneda((parseFloat(datosFormulario.monto_total) || 0) * participante.porcentaje / 100)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="alert alert--error">
              <div className="alert__icon">
                <i className="fas fa-exclamation-circle"></i>
              </div>
              <div className="alert__content">
                <p className="alert__message">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setError('')}
                className="alert__close"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          )}

          <div className="form-actions">
            <button 
              type="submit" 
              disabled={cargando}
              className="btn btn--primary btn--lg"
            >
              {cargando ? (
                <>
                  <i className="fas fa-spinner icon--spin"></i>
                  Registrando gasto...
                </>
              ) : (
                <>
                  <i className="fas fa-check"></i>
                  Registrar Gasto
                </>
              )}
            </button>
            
            <button 
              type="button" 
              onClick={() => navigate('/gastos')}
              className="btn btn--outline btn--secondary btn--lg"
            >
              <i className="fas fa-times"></i>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CrearGasto;