import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { reportesService } from '../services/api';

const TarjetaInforme = ({ titulo, valor, subtitulo, icono, color = 'primary' }) => {
  return (
    <div className={`report-stat-card report-stat-card--${color}`}>
      <div className="report-stat-card__glow"></div>
      <div className="report-stat-card__content">
        <div className="report-stat-card__icon">
          <i className={icono}></i>
        </div>
        <div className="report-stat-card__info">
          <h3 className="report-stat-card__title">{titulo}</h3>
          <p className="report-stat-card__value">{valor}</p>
          {subtitulo && <p className="report-stat-card__subtitle">{subtitulo}</p>}
        </div>
      </div>
      <div className="report-stat-card__pattern"></div>
    </div>
  );
};

const FilaGasto = ({ gasto }) => (
  <tr className="report-table__row">
    <td className="report-table__cell">
      <div className="expense-info">
        <div className="expense-info__title">
          <i className="fas fa-receipt"></i> {gasto.descripcion}
        </div>
        <div className="expense-info__group">
          <i className="fas fa-user-friends"></i> {gasto.grupo_nombre}
        </div>
      </div>
    </td>
    <td className="report-table__cell">
      <div className="date-display">
        <i className="fas fa-calendar-alt"></i>
        {new Date(gasto.fecha).toLocaleDateString('es-ES', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })}
      </div>
    </td>
    <td className="report-table__cell">
      <div className="amount-display amount-display--expense">
        <i className="fas fa-money-bill-alt"></i>
        ${gasto.monto.toFixed(2)}
      </div>
    </td>
    <td className="report-table__cell">
      <div className="creator-info">
        <i className="fas fa-user"></i> {gasto.creado_por_nombre}
      </div>
    </td>
    <td className="report-table__cell">
      <span className={`report-badge report-badge--${gasto.estado.toLowerCase()}`}>
        <i className={`fas ${
          gasto.estado === 'ACTIVO' ? 'fa-check-circle' :
          gasto.estado === 'PAGADO' ? 'fa-money-check-alt' : 'fa-clock'
        }`}></i>
        {gasto.estado}
      </span>
    </td>
  </tr>
);

const FilaPago = ({ pago }) => (
  <tr className="report-table__row">
    <td className="report-table__cell">
      <div className="payment-info">
        <div className="payment-info__user">
          <i className="fas fa-user-check"></i> {pago.usuario_nombre}
        </div>
        <div className="payment-info__expense">
          <i className="fas fa-receipt"></i> {pago.gasto_descripcion}
        </div>
      </div>
    </td>
    <td className="report-table__cell">
      <div className="date-display">
        <i className="fas fa-calendar-check"></i>
        {new Date(pago.fecha_pago).toLocaleDateString('es-ES', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })}
      </div>
    </td>
    <td className="report-table__cell">
      <div className="amount-display amount-display--payment">
        <i className="fas fa-coins"></i>
        ${pago.monto.toFixed(2)}
      </div>
    </td>
    <td className="report-table__cell">
      <span className={`report-badge report-badge--${pago.estado.toLowerCase()}`}>
        <i className={`fas ${
          pago.estado === 'CONFIRMADO' ? 'fa-check-double' :
          pago.estado === 'PENDIENTE' ? 'fa-hourglass-half' : 'fa-times-circle'
        }`}></i>
        {pago.estado}
      </span>
    </td>
    <td className="report-table__cell">
      <div className="reference-info">
        <i className="fas fa-hashtag"></i>
        <code className="reference-code">{pago.numero_referencia}</code>
      </div>
    </td>
  </tr>
);

const SelectorFecha = ({ fechaInicio, fechaFin, onCambioFecha }) => (
  <div className="date-selector">
    <div className="date-selector__container">
      <div className="date-selector__field">
        <label className="date-selector__label">
          <i className="fas fa-calendar-plus"></i> Fecha Inicio
        </label>
        <div className="date-selector__input-wrapper">
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => onCambioFecha('inicio', e.target.value)}
            className="date-selector__input"
          />
        </div>
      </div>
      <div className="date-selector__separator">
        <i className="fas fa-arrow-right"></i>
      </div>
      <div className="date-selector__field">
        <label className="date-selector__label">
          <i className="fas fa-calendar-minus"></i> Fecha Fin
        </label>
        <div className="date-selector__input-wrapper">
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => onCambioFecha('fin', e.target.value)}
            className="date-selector__input"
          />
        </div>
      </div>
    </div>
  </div>
);

const Reportes = () => {
  const navigate = useNavigate();
  const [resumenMensual, setResumenMensual] = useState(null);
  const [balanceDetallado, setBalanceDetallado] = useState(null);
  const [gastosRecientes, setGastosRecientes] = useState([]);
  const [pagosRecientes, setPagosRecientes] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [vistaActiva, setVistaActiva] = useState('resumen');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  
  // Estados para análisis avanzado
  const [tendenciasData, setTendenciasData] = useState(null);
  const [comparativasData, setComparativasData] = useState(null);
  const [categoriasData, setCategoriasData] = useState(null);
  const [estadisticasAvanzadas, setEstadisticasAvanzadas] = useState(null);
  
  // Filtros de fecha
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  useEffect(() => {
    // Establecer fechas por defecto (último mes)
    const hoy = new Date();
    const hace30Dias = new Date(hoy.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    setFechaFin(hoy.toISOString().split('T')[0]);
    setFechaInicio(hace30Dias.toISOString().split('T')[0]);
  }, []);

  const cargarDatosVista = useCallback(async () => {
    try {
      if (vistaActiva === 'gastos') {
        const gastosRes = await reportesService.obtenerGastosDetallados(fechaInicio, fechaFin);
        setGastosRecientes(gastosRes.data.gastos || []);
      } else if (vistaActiva === 'pagos') {
        const pagosRes = await reportesService.obtenerPagosDetallados(fechaInicio, fechaFin);
        setPagosRecientes(pagosRes.data.pagos || []);
      }
    } catch (error) {
      console.error('Error al cargar datos de vista:', error);
      // En caso de error, usar arrays vacíos
      if (vistaActiva === 'gastos') {
        setGastosRecientes([]);
      } else if (vistaActiva === 'pagos') {
        setPagosRecientes([]);
      }
    }
  }, [vistaActiva, fechaInicio, fechaFin]);

  // Funciones de cálculo para análisis avanzado
  const calcularTendencias = useCallback((gastos, pagos) => {
    // Validar que tenemos datos
    if (!gastos || !Array.isArray(gastos) || gastos.length === 0) {
      setTendenciasData({
        crecimiento: 0,
        eficiencia: 0,
        actividad: Array(7).fill(0),
        totalUltimoMes: 0,
        totalMesAnterior: 0
      });
      return;
    }

    const hoy = new Date();
    const hace30Dias = new Date(hoy.getTime() - 30 * 24 * 60 * 60 * 1000);
    const hace60Dias = new Date(hoy.getTime() - 60 * 24 * 60 * 60 * 1000);
    
    // Gastos último mes vs mes anterior
    const gastosUltimoMes = gastos.filter(g => new Date(g.fecha) >= hace30Dias);
    const gastosMesAnterior = gastos.filter(g => 
      new Date(g.fecha) >= hace60Dias && new Date(g.fecha) < hace30Dias
    );
    
    const totalUltimoMes = gastosUltimoMes.reduce((sum, g) => sum + (parseFloat(g.monto) || 0), 0);
    const totalMesAnterior = gastosMesAnterior.reduce((sum, g) => sum + (parseFloat(g.monto) || 0), 0);
    const crecimiento = totalMesAnterior > 0 ? 
      ((totalUltimoMes - totalMesAnterior) / totalMesAnterior * 100) : 0;
    
    // Eficiencia de pagos
    const pagosArray = Array.isArray(pagos) ? pagos : [];
    const pagosConfirmados = pagosArray.filter(p => p.estado === 'CONFIRMADO');
    const eficiencia = pagosArray.length > 0 ? (pagosConfirmados.length / pagosArray.length * 100) : 0;
    
    // Frecuencia de actividad por día de la semana
    const actividadSemanal = Array(7).fill(0);
    gastosUltimoMes.forEach(gasto => {
      const dia = new Date(gasto.fecha).getDay();
      actividadSemanal[dia]++;
    });
    
    setTendenciasData({
      crecimiento: crecimiento,
      eficiencia: eficiencia,
      actividad: actividadSemanal,
      totalUltimoMes: totalUltimoMes,
      totalMesAnterior: totalMesAnterior
    });
  }, []);

  const calcularComparativas = useCallback((gastos) => {
    if (!gastos || !Array.isArray(gastos) || gastos.length === 0) {
      setComparativasData({
        mesActual: 0,
        mesAnterior: 0,
        mejora: 0,
        ranking: []
      });
      return;
    }

    const hoy = new Date();
    const inicioMesActual = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const inicioMesAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
    const finMesAnterior = new Date(hoy.getFullYear(), hoy.getMonth(), 0);
    
    const gastosEsteMes = gastos.filter(g => new Date(g.fecha) >= inicioMesActual);
    const gastosMesAnterior = gastos.filter(g => 
      new Date(g.fecha) >= inicioMesAnterior && new Date(g.fecha) <= finMesAnterior
    );
    
    const totalEsteMes = gastosEsteMes.reduce((sum, g) => sum + (parseFloat(g.monto) || 0), 0);
    const totalMesAnterior = gastosMesAnterior.reduce((sum, g) => sum + (parseFloat(g.monto) || 0), 0);
    
    // Ranking de grupos
    const grupoGastos = {};
    gastos.forEach(gasto => {
      const grupo = gasto.grupo_nombre || 'Sin grupo';
      if (!grupoGastos[grupo]) grupoGastos[grupo] = 0;
      grupoGastos[grupo] += (parseFloat(gasto.monto) || 0);
    });
    
    const ranking = Object.entries(grupoGastos)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([nombre, total]) => ({ nombre, total }));
    
    setComparativasData({
      mesActual: totalEsteMes,
      mesAnterior: totalMesAnterior,
      mejora: totalMesAnterior > 0 ? ((totalMesAnterior - totalEsteMes) / totalMesAnterior * 100) : 0,
      ranking: ranking
    });
  }, []);

  const calcularCategorias = useCallback((gastos) => {
    // Mapear categorías basándose en descripción o grupo
    const categorias = {
      'Comida': { total: 0, gastos: 0, color: '#4CAF50' },
      'Transporte': { total: 0, gastos: 0, color: '#2196F3' },
      'Entretenimiento': { total: 0, gastos: 0, color: '#FF9800' },
      'Otros': { total: 0, gastos: 0, color: '#9C27B0' }
    };
    
    if (!gastos || !Array.isArray(gastos) || gastos.length === 0) {
      // Calcular porcentajes (todos serán 0)
      Object.keys(categorias).forEach(key => {
        categorias[key].porcentaje = 0;
      });
      
      setCategoriasData({
        distribucion: categorias,
        total: 0
      });
      return;
    }

    gastos.forEach(gasto => {
      const desc = (gasto.descripcion || '').toLowerCase();
      let categoria = 'Otros';
      
      if (desc.includes('comida') || desc.includes('restaurante') || desc.includes('pizza') || 
          desc.includes('almuerzo') || desc.includes('cena') || desc.includes('desayuno')) {
        categoria = 'Comida';
      } else if (desc.includes('uber') || desc.includes('taxi') || desc.includes('bus') || 
                 desc.includes('metro') || desc.includes('gasolina') || desc.includes('transporte')) {
        categoria = 'Transporte';
      } else if (desc.includes('cine') || desc.includes('bar') || desc.includes('fiesta') || 
                 desc.includes('concierto') || desc.includes('juego') || desc.includes('entretenimiento')) {
        categoria = 'Entretenimiento';
      }
      
      categorias[categoria].total += (parseFloat(gasto.monto) || 0);
      categorias[categoria].gastos += 1;
    });
    
    const total = Object.values(categorias).reduce((sum, cat) => sum + cat.total, 0);
    
    // Calcular porcentajes
    Object.keys(categorias).forEach(key => {
      categorias[key].porcentaje = total > 0 ? (categorias[key].total / total * 100) : 0;
    });
    
    setCategoriasData({
      distribucion: categorias,
      total: total
    });
  }, []);

  const calcularEstadisticasAvanzadas = useCallback((gastos, pagos) => {
    if (!gastos || !pagos) {
      setEstadisticasAvanzadas({
        kpis: { promedioDiario: 0, tasaPago: 0, gastoPorPersona: 0, totalGastos: 0 },
        pronostico: { estimadoMes: 0, confianza: 0 },
        insights: []
      });
      return;
    }

    const hoy = new Date();
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    
    // KPIs
    const gastosEsteMes = gastos.filter(g => g.fecha && new Date(g.fecha) >= inicioMes);
    const pagosEsteMes = pagos.filter(p => p.fecha_pago && new Date(p.fecha_pago) >= inicioMes);
    
    const totalGastosEsteMes = gastosEsteMes.reduce((sum, g) => sum + (g.monto || 0), 0);
    const totalPagosEsteMes = pagosEsteMes.reduce((sum, p) => sum + (p.monto || 0), 0);
    
    const promedioDiario = gastosEsteMes.length > 0 ? totalGastosEsteMes / hoy.getDate() : 0;
    
    // Mejorar cálculo de tasa de pago usando montos
    const tasaPago = totalGastosEsteMes > 0 ? (totalPagosEsteMes / totalGastosEsteMes * 100) : 0;
    
    const personasUnicas = new Set(gastosEsteMes.map(g => g.creado_por_nombre).filter(Boolean));
    const gastoPorPersona = personasUnicas.size > 0 ? totalGastosEsteMes / personasUnicas.size : 0;
    
    // Pronóstico simple basado en promedio
    const diasRestantes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate() - hoy.getDate();
    const pronosticoMes = promedioDiario * (hoy.getDate() + diasRestantes);
    
    // Insights mejorados
    const insights = [];
    
    if (tasaPago > 80) {
      insights.push({
        tipo: 'positive',
        titulo: 'Excelente tasa de pagos',
        descripcion: `${tasaPago.toFixed(1)}% de los gastos han sido pagados ($${totalPagosEsteMes.toFixed(2)} de $${totalGastosEsteMes.toFixed(2)}). ¡Muy buen trabajo del equipo!`
      });
    } else if (tasaPago < 50) {
      insights.push({
        tipo: 'warning',
        titulo: 'Pagos pendientes',
        descripcion: `Solo ${tasaPago.toFixed(1)}% de los gastos han sido pagados ($${totalPagosEsteMes.toFixed(2)} de $${totalGastosEsteMes.toFixed(2)}). Considera enviar recordatorios.`
      });
    }
    
    if (promedioDiario > 50) {
      insights.push({
        tipo: 'info',
        titulo: 'Gasto diario elevado',
        descripcion: `El promedio diario es $${promedioDiario.toFixed(2)}. Monitorea los gastos grandes.`
      });
    }
    
    if (gastosEsteMes.length > 20) {
      insights.push({
        tipo: 'positive',
        titulo: 'Alta actividad',
        descripcion: `${gastosEsteMes.length} gastos registrados este mes. El grupo está muy activo.`
      });
    }
    
    if (pagosEsteMes.length > gastosEsteMes.length * 0.8) {
      insights.push({
        tipo: 'positive',
        titulo: 'Pagos al día',
        descripcion: `${pagosEsteMes.length} pagos realizados este mes. El grupo mantiene un buen ritmo de pagos.`
      });
    }
    
    setEstadisticasAvanzadas({
      kpis: {
        promedioDiario: promedioDiario,
        tasaPago: tasaPago,
        gastoPorPersona: gastoPorPersona,
        totalGastos: gastosEsteMes.length
      },
      pronostico: {
        estimadoMes: pronosticoMes,
        confianza: Math.min(95, 60 + (gastosEsteMes.length * 2))
      },
      insights: insights
    });
  }, []);

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      setError('');

      // Validar que las fechas estén disponibles
      if (!fechaInicio || !fechaFin) {
        console.log('Fechas no disponibles aún, saltando carga de datos detallados');
        setCargando(false);
        return;
      }

      // Obtener mes y año actuales
      const fechaActual = new Date();
      const mesActual = fechaActual.getMonth() + 1; // getMonth() devuelve 0-11
      const añoActual = fechaActual.getFullYear();

      try {
        // Cargar datos principales desde la base de datos
        const [resumenRes, gastosRes, pagosRes] = await Promise.all([
          reportesService.obtenerResumenMensual(mesActual, añoActual),
          reportesService.obtenerGastosDetallados(fechaInicio, fechaFin),
          reportesService.obtenerPagosDetallados(fechaInicio, fechaFin)
        ]);

        setResumenMensual(resumenRes.data);
        const gastosData = gastosRes.data.gastos || [];
        const pagosData = pagosRes.data.pagos || [];
        
        setGastosRecientes(gastosData);
        setPagosRecientes(pagosData);
        
        console.log('Datos cargados exitosamente desde la base de datos');
      } catch (apiError) {
        console.error('Error al conectar con la base de datos:', apiError);
        setError(`Error al cargar datos: ${apiError.response?.data?.error || apiError.message}`);
        return; // No continuar con datos de ejemplo
      }
      
      // Balance detallado requiere un grupo específico, no está disponible en vista general
      setBalanceDetallado(null);
      
      // Cargar estadísticas avanzadas desde la base de datos
      try {
        const statsRes = await reportesService.obtenerEstadisticasAvanzadas();
        setEstadisticas(statsRes.data);
        console.log('Estadísticas avanzadas cargadas desde la base de datos');
      } catch (error) {
        console.error('Error al cargar estadísticas avanzadas:', error);
        setEstadisticas({
          grupos: { total: 0 },
          gastos: { total_participando: 0, total_creados: 0 },
          pagos: { realizados: 0, recibidos: 0 },
          montos: { total_gastado: 0.0, total_debe: 0.0, total_pagado: 0.0, pendiente_recibir: 0.0 }
        });
      }

      // NO ejecutar cálculos aquí para evitar bucles infinitos
      // Los cálculos se ejecutarán cuando cambien los estados
      
      // Cargar datos específicos de la vista activa
      await cargarDatosVista();
      
    } catch (error) {
      console.error('Error al cargar reportes:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      setError(`Error al cargar los datos de reportes: ${error.response?.data?.error || error.message}`);
    } finally {
      setCargando(false);
    }
  }, [fechaInicio, fechaFin, cargarDatosVista]);

  // Efecto separado para cálculos cuando cambian los datos
  useEffect(() => {
    if (gastosRecientes.length > 0 || pagosRecientes.length > 0) {
      calcularTendencias(gastosRecientes, pagosRecientes);
      calcularComparativas(gastosRecientes);
      calcularCategorias(gastosRecientes);
      calcularEstadisticasAvanzadas(gastosRecientes, pagosRecientes);
    }
  }, [gastosRecientes, pagosRecientes, calcularTendencias, calcularComparativas, calcularCategorias, calcularEstadisticasAvanzadas]);

  useEffect(() => {
    if (fechaInicio && fechaFin) {
      cargarDatos();
    }
  }, [fechaInicio, fechaFin, cargarDatos]);

  // Eliminar el segundo useEffect que causa el bucle infinito
  // useEffect(() => {
  //   if (fechaInicio && fechaFin) {
  //     cargarDatosVista();
  //   }
  // }, [cargarDatosVista, fechaInicio, fechaFin]);

  const exportarExcel = async () => {
    try {
      setMensaje('Generando reporte...');
      const response = await reportesService.exportarExcel('completo', fechaInicio, fechaFin);
      
      // Crear enlace de descarga
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reporte_divipay_${fechaInicio}_${fechaFin}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      setMensaje('Reporte exportado exitosamente');
    } catch (error) {
      console.error('Error al exportar reporte:', error);
      setError('Error al exportar el reporte');
    }
  };

  const manejarCambioFecha = (tipo, valor) => {
    if (tipo === 'inicio') {
      setFechaInicio(valor);
    } else {
      setFechaFin(valor);
    }
  };

  if (cargando) {
    return (
      <div className="report-loading">
        <div className="report-loading__spinner">
          <i className="fas fa-chart-line fa-spin"></i>
        </div>
        <div className="report-loading__text">
          <i className="fas fa-chart-bar"></i> Cargando análisis...
        </div>
      </div>
    );
  }

  return (
    <div className="reports-container">
      {/* Header Principal con Glassmorphism */}
      <div className="reports-header">
        <div className="reports-header__background"></div>
        <div className="reports-header__content">
          <div className="reports-header__main">
            <div className="reports-header__title-section">
              <h1 className="reports-title">
                <i className="fas fa-chart-pie"></i>
                Reportes y Análisis
              </h1>
              <p className="reports-subtitle">
                <i className="fas fa-chart-bar"></i>
                Análisis detallado de gastos y pagos con métricas avanzadas
              </p>
            </div>
            <div className="reports-header__actions">
              <button
                onClick={exportarExcel}
                className="btn btn--primary btn--glow"
              >
                <i className="fas fa-file-excel"></i> Exportar Excel
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="btn btn--secondary btn--outline"
              >
                <i className="fas fa-chart-line"></i> Volver al Dashboard
              </button>
            </div>
          </div>
        </div>
        <div className="reports-header__decoration">
          <div className="decoration-orb decoration-orb--1"></div>
          <div className="decoration-orb decoration-orb--2"></div>
          <div className="decoration-orb decoration-orb--3"></div>
        </div>
      </div>

      <div className="reports-content">
        {/* Sistema de Alertas */}
        {error && (
          <div className="report-alert report-alert--error">
            <div className="report-alert__icon">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <div className="report-alert__content">
              <div className="report-alert__title">Error en el sistema</div>
              <p className="report-alert__message">{error}</p>
            </div>
            <button
              onClick={() => setError('')}
              className="report-alert__close"
            >
              <i className="fas fa-times"></i>
            </button>
            <div className="report-alert__progress"></div>
          </div>
        )}
        
        {mensaje && (
          <div className="report-alert report-alert--success">
            <div className="report-alert__icon">
              <i className="fas fa-check-circle"></i>
            </div>
            <div className="report-alert__content">
              <div className="report-alert__title">Operación exitosa</div>
              <p className="report-alert__message">{mensaje}</p>
            </div>
            <button
              onClick={() => setMensaje('')}
              className="report-alert__close"
            >
              <i className="fas fa-times"></i>
            </button>
            <div className="report-alert__progress"></div>
          </div>
        )}

        {/* Grid de Estadísticas con Efectos 3D */}
        {(estadisticas || resumenMensual) && (
          <div className="reports-stats">
            <div className="reports-stats__header">
              <h2 className="reports-stats__title">
                <i className="fas fa-tachometer-alt"></i>
                Dashboard de Métricas
              </h2>
              <div className="reports-stats__subtitle">
                <i className="fas fa-chart-bar"></i>
                Visión general del rendimiento financiero
              </div>
            </div>
            <div className="reports-stats__grid">
              <TarjetaInforme
                titulo="Gastos Totales"
                valor={`$${(resumenMensual?.gastos_totales || estadisticas?.montos?.total_gastado || 0).toFixed(2)}`}
                subtitulo="Este mes"
                icono="fas fa-money-bill-wave"
                color="blue"
              />
              <TarjetaInforme
                titulo="Pagos Confirmados"
                valor={`$${(resumenMensual?.pagos_confirmados || estadisticas?.montos?.total_pagado || 0).toFixed(2)}`}
                subtitulo="Confirmados"
                icono="fas fa-check-circle"
                color="green"
              />
              <TarjetaInforme
                titulo="Pendiente Pagar"
                valor={`$${(estadisticas?.montos?.total_debe || 0).toFixed(2)}`}
                subtitulo="Por confirmar"
                icono="fas fa-clock"
                color="orange"
              />
              <TarjetaInforme
                titulo="Por Recibir"
                valor={`$${(estadisticas?.montos?.pendiente_recibir || 0).toFixed(2)}`}
                subtitulo="Esperando pago"
                icono="fas fa-inbox"
                color="purple"
              />
              <TarjetaInforme
                titulo="Balance Personal"
                valor={`$${(balanceDetallado?.balance_personal || 0).toFixed(2)}`}
                subtitulo={balanceDetallado?.balance_personal >= 0 ? 'A favor' : 'Debe'}
                icono="fas fa-chart-bar"
                color={balanceDetallado?.balance_personal >= 0 ? 'green' : 'red'}
              />
            </div>
          </div>
        )}

        {/* Controles de Filtrado */}
        <div className="reports-controls">
          <div className="reports-controls__header">
            <h3 className="reports-controls__title">
              <i className="fas fa-filter"></i>
              Filtros de Búsqueda
            </h3>
          </div>
          <SelectorFecha
            fechaInicio={fechaInicio}
            fechaFin={fechaFin}
            onCambioFecha={manejarCambioFecha}
          />
        </div>

        {/* Navegación de Pestañas Neumorphism */}
        <div className="reports-navigation">
          <div className="reports-tabs">
            <div className="reports-tabs__header">
              <h3 className="reports-tabs__title">
                <i className="fas fa-layer-group"></i>
                Secciones de Análisis
              </h3>
            </div>
            <nav className="reports-tabs__nav">
              {[
                { id: 'resumen', label: 'Resumen General', icon: 'fas fa-chart-pie' },
                { id: 'gastos', label: 'Gastos Detallados', icon: 'fas fa-receipt' },
                { id: 'pagos', label: 'Pagos Detallados', icon: 'fas fa-credit-card' },
                { id: 'balance', label: 'Balance por Grupos', icon: 'fas fa-balance-scale' },
                { id: 'tendencias', label: 'Análisis de Tendencias', icon: 'fas fa-chart-line' },
                { id: 'comparativas', label: 'Comparativas', icon: 'fas fa-chart-bar' },
                { id: 'categorias', label: 'Por Categorías', icon: 'fas fa-tags' },
                { id: 'estadisticas', label: 'Estadísticas Avanzadas', icon: 'fas fa-calculator' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setVistaActiva(tab.id)}
                  className={`reports-tab ${vistaActiva === tab.id ? 'reports-tab--active' : ''}`}
                >
                  <div className="reports-tab__icon">
                    <i className={tab.icon}></i>
                  </div>
                  <span className="reports-tab__label">{tab.label}</span>
                  <div className="reports-tab__indicator"></div>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Contenido Dinámico de Pestañas */}
        <div className="reports-content-area">
          {vistaActiva === 'resumen' && (
            <div className="report-section report-section--summary">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-chart-pie"></i>
                  Resumen General del Período
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-info-circle"></i>
                  Métricas clave y tendencias de actividad
                </div>
              </div>
              
              {resumenMensual && (
                <div className="summary-cards">
                  <div className="summary-card summary-card--activity">
                    <div className="summary-card__header">
                      <div className="summary-card__icon">
                        <i className="fas fa-chart-line"></i>
                      </div>
                      <h4 className="summary-card__title">Actividad del Mes</h4>
                    </div>
                    <div className="summary-card__content">
                      <div className="summary-metric">
                        <div className="summary-metric__icon">
                          <i className="fas fa-receipt"></i>
                        </div>
                        <div className="summary-metric__info">
                          <span className="summary-metric__label">Total de gastos:</span>
                          <span className="summary-metric__value">{resumenMensual.total_gastos}</span>
                        </div>
                      </div>
                      <div className="summary-metric">
                        <div className="summary-metric__icon">
                          <i className="fas fa-credit-card"></i>
                        </div>
                        <div className="summary-metric__info">
                          <span className="summary-metric__label">Total de pagos:</span>
                          <span className="summary-metric__value">{resumenMensual.total_pagos}</span>
                        </div>
                      </div>
                      <div className="summary-metric">
                        <div className="summary-metric__icon">
                          <i className="fas fa-users"></i>
                        </div>
                        <div className="summary-metric__info">
                          <span className="summary-metric__label">Grupos activos:</span>
                          <span className="summary-metric__value">{resumenMensual.grupos_activos}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="summary-card summary-card--financial">
                    <div className="summary-card__header">
                      <div className="summary-card__icon">
                        <i className="fas fa-dollar-sign"></i>
                      </div>
                      <h4 className="summary-card__title">Análisis Financiero</h4>
                    </div>
                    <div className="summary-card__content">
                      <div className="summary-metric">
                        <div className="summary-metric__icon">
                          <i className="fas fa-calculator"></i>
                        </div>
                        <div className="summary-metric__info">
                          <span className="summary-metric__label">Promedio por gasto:</span>
                          <span className="summary-metric__value summary-metric__value--currency">
                            ${resumenMensual.promedio_gasto?.toFixed(2) || '0.00'}
                          </span>
                        </div>
                      </div>
                      <div className="summary-metric">
                        <div className="summary-metric__icon">
                          <i className="fas fa-arrow-up"></i>
                        </div>
                        <div className="summary-metric__info">
                          <span className="summary-metric__label">Gasto máximo:</span>
                          <span className="summary-metric__value summary-metric__value--currency">
                            ${resumenMensual.gasto_maximo?.toFixed(2) || '0.00'}
                          </span>
                        </div>
                      </div>
                      <div className="summary-metric">
                        <div className="summary-metric__icon">
                          <i className="fas fa-percentage"></i>
                        </div>
                        <div className="summary-metric__info">
                          <span className="summary-metric__label">Eficiencia de pago:</span>
                          <span className="summary-metric__value summary-metric__value--percentage">
                            {resumenMensual.eficiencia_pago?.toFixed(1) || '0'}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {vistaActiva === 'gastos' && (
            <div className="report-section report-section--expenses">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-receipt"></i>
                  Gastos Detallados
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-list-alt"></i>
                  Registro completo de gastos del período seleccionado
                </div>
              </div>
              {gastosRecientes.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__icon">
                    <i className="fas fa-receipt"></i>
                  </div>
                  <h4 className="empty-state__title">Sin gastos registrados</h4>
                  <p className="empty-state__message">
                    No hay gastos en el período seleccionado
                  </p>
                </div>
              ) : (
                <div className="report-table-container">
                  <table className="report-table">
                    <thead className="report-table__head">
                      <tr className="report-table__header-row">
                        <th className="report-table__header">
                          <i className="fas fa-tag"></i> Descripción
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-calendar"></i> Fecha
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-money-bill"></i> Monto
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-user"></i> Creado por
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-flag"></i> Estado
                        </th>
                      </tr>
                    </thead>
                    <tbody className="report-table__body">
                      {gastosRecientes.map(gasto => (
                        <FilaGasto key={gasto.id} gasto={gasto} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {vistaActiva === 'pagos' && (
            <div className="report-section report-section--payments">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-credit-card"></i>
                  Pagos Detallados
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-money-check"></i>
                  Historial completo de transacciones y pagos
                </div>
              </div>
              {pagosRecientes.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__icon">
                    <i className="fas fa-credit-card"></i>
                  </div>
                  <h4 className="empty-state__title">Sin pagos registrados</h4>
                  <p className="empty-state__message">
                    No hay pagos en el período seleccionado
                  </p>
                </div>
              ) : (
                <div className="report-table-container">
                  <table className="report-table">
                    <thead className="report-table__head">
                      <tr className="report-table__header-row">
                        <th className="report-table__header">
                          <i className="fas fa-user-check"></i> Usuario / Gasto
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-calendar-check"></i> Fecha
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-dollar-sign"></i> Monto
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-flag"></i> Estado
                        </th>
                        <th className="report-table__header">
                          <i className="fas fa-hashtag"></i> Referencia
                        </th>
                      </tr>
                    </thead>
                    <tbody className="report-table__body">
                      {pagosRecientes.map(pago => (
                        <FilaPago key={pago.id} pago={pago} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {vistaActiva === 'balance' && (
            <div className="report-section report-section--balance">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-balance-scale"></i>
                  Balance por Grupos
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-chart-bar"></i>
                  Distribución financiera y estado de cuenta por grupo
                </div>
              </div>
              {balanceDetallado && balanceDetallado.grupos ? (
                <div className="balance-grid">
                  {balanceDetallado.grupos.map(grupo => (
                    <div key={grupo.grupo_id} className="balance-card">
                      <div className="balance-card__header">
                        <div className="balance-card__icon">
                          <i className="fas fa-building"></i>
                        </div>
                        <div className="balance-card__title-section">
                          <h4 className="balance-card__title">{grupo.grupo_nombre}</h4>
                          <div className={`balance-card__amount balance-card__amount--${
                            grupo.balance >= 0 ? 'positive' : 'negative'
                          }`}>
                            <i className={`fas ${grupo.balance >= 0 ? 'fa-arrow-up' : 'fa-arrow-down'}`}></i>
                            ${grupo.balance.toFixed(2)}
                          </div>
                        </div>
                      </div>
                      <div className="balance-card__metrics">
                        <div className="balance-metric">
                          <div className="balance-metric__icon">
                            <i className="fas fa-money-bill-wave"></i>
                          </div>
                          <div className="balance-metric__info">
                            <span className="balance-metric__label">Total gastado:</span>
                            <span className="balance-metric__value">${grupo.total_gastado.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="balance-metric">
                          <div className="balance-metric__icon">
                            <i className="fas fa-hand-holding-usd"></i>
                          </div>
                          <div className="balance-metric__info">
                            <span className="balance-metric__label">Total pagado:</span>
                            <span className="balance-metric__value">${grupo.total_pagado.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="balance-metric">
                          <div className="balance-metric__icon">
                            <i className="fas fa-hourglass-half"></i>
                          </div>
                          <div className="balance-metric__info">
                            <span className="balance-metric__label">Pendiente:</span>
                            <span className="balance-metric__value">${grupo.pendiente.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="balance-card__footer">
                        <div className="balance-progress">
                          <div 
                            className="balance-progress__bar"
                            style={{
                              width: `${grupo.total_gastado > 0 ? (grupo.total_pagado / grupo.total_gastado) * 100 : 0}%`
                            }}
                          ></div>
                        </div>
                        <div className="balance-progress__label">
                          {grupo.total_gastado > 0 ? 
                            `${((grupo.total_pagado / grupo.total_gastado) * 100).toFixed(1)}% completado` :
                            'Sin actividad'
                          }
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state__icon">
                    <i className="fas fa-balance-scale"></i>
                  </div>
                  <h4 className="empty-state__title">Sin datos de balance</h4>
                  <p className="empty-state__message">
                    No hay datos de balance disponibles para el período seleccionado
                  </p>
                </div>
              )}
            </div>
          )}

          {vistaActiva === 'tendencias' && (
            <div className="report-section report-section--trends">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-chart-line"></i>
                  Análisis de Tendencias
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-trending-up"></i>
                  Evolución temporal de gastos y patrones de comportamiento
                </div>
              </div>
              
              <div className="trends-analysis">
                <div className="trends-cards">
                  <div className="trend-card trend-card--growth">
                    <div className="trend-card__header">
                      <div className="trend-card__icon">
                        <i className="fas fa-arrow-trend-up"></i>
                      </div>
                      <h4 className="trend-card__title">Tendencia de Gastos</h4>
                    </div>
                    <div className="trend-card__content">
                      <div className="trend-metric">
                        <div className="trend-metric__value trend-metric__value--growth">
                          <i className={`fas ${tendenciasData?.crecimiento >= 0 ? 'fa-arrow-up' : 'fa-arrow-down'}`}></i>
                          {tendenciasData?.crecimiento >= 0 ? '+' : ''}{tendenciasData?.crecimiento?.toFixed(1) || 0}%
                        </div>
                        <div className="trend-metric__label">vs. mes anterior</div>
                      </div>
                      <div className="trend-chart">
                        <div className="trend-chart__bar" style={{height: '30%'}}></div>
                        <div className="trend-chart__bar" style={{height: '45%'}}></div>
                        <div className="trend-chart__bar" style={{height: '60%'}}></div>
                        <div className="trend-chart__bar trend-chart__bar--current" style={{height: '80%'}}></div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="trend-card trend-card--efficiency">
                    <div className="trend-card__header">
                      <div className="trend-card__icon">
                        <i className="fas fa-gauge-high"></i>
                      </div>
                      <h4 className="trend-card__title">Eficiencia de Pagos</h4>
                    </div>
                    <div className="trend-card__content">
                      <div className="trend-metric">
                        <div className="trend-metric__value trend-metric__value--positive">
                          {tendenciasData?.eficiencia?.toFixed(1) || 0}%
                        </div>
                        <div className="trend-metric__label">promedio del período</div>
                      </div>
                      <div className="efficiency-gauge">
                        <div className="gauge-progress" style={{
                          transform: `rotate(${(tendenciasData?.eficiencia || 0) * 1.8}deg)`
                        }}></div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="trend-card trend-card--frequency">
                    <div className="trend-card__header">
                      <div className="trend-card__icon">
                        <i className="fas fa-clock"></i>
                      </div>
                      <h4 className="trend-card__title">Frecuencia de Actividad</h4>
                    </div>
                    <div className="trend-card__content">
                      <div className="activity-heatmap">
                        <div className="heatmap-grid">
                          {Array.from({ length: 7 }, (_, i) => {
                            const actividad = tendenciasData?.actividad?.[i] || 0;
                            const maxActividad = Math.max(...(tendenciasData?.actividad || [1]));
                            const nivel = maxActividad > 0 ? Math.max(1, Math.ceil((actividad / maxActividad) * 4)) : 1;
                            return (
                              <div key={i} className="heatmap-day">
                                <div className="heatmap-label">
                                  {['L', 'M', 'X', 'J', 'V', 'S', 'D'][i]}
                                </div>
                                <div className={`heatmap-value heatmap-value--${nivel}`}></div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="activity-legend">
                        <span className="legend-label">Menos activo</span>
                        <div className="legend-scale">
                          <div className="legend-item legend-item--1"></div>
                          <div className="legend-item legend-item--2"></div>
                          <div className="legend-item legend-item--3"></div>
                          <div className="legend-item legend-item--4"></div>
                        </div>
                        <span className="legend-label">Más activo</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {vistaActiva === 'comparativas' && (
            <div className="report-section report-section--comparatives">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-chart-bar"></i>
                  Análisis Comparativo
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-balance-scale-right"></i>
                  Comparación de métricas entre períodos y grupos
                </div>
              </div>
              
              <div className="comparative-analysis">
                <div className="comparison-cards">
                  <div className="comparison-card">
                    <div className="comparison-card__header">
                      <h4 className="comparison-card__title">
                        <i className="fas fa-calendar-week"></i>
                        Comparación Mensual
                      </h4>
                    </div>
                    <div className="comparison-card__content">
                      <div className="comparison-bars">
                        <div className="comparison-bar">
                          <div className="comparison-bar__label">Mes anterior</div>
                          <div className="comparison-bar__track">
                            <div className="comparison-bar__fill comparison-bar__fill--previous" style={{
                              width: `${comparativasData && comparativasData.mesActual > 0 ? 
                                (comparativasData.mesAnterior / Math.max(comparativasData.mesActual, comparativasData.mesAnterior) * 100) : 0}%`
                            }}></div>
                          </div>
                          <div className="comparison-bar__value">${comparativasData?.mesAnterior?.toFixed(2) || '0.00'}</div>
                        </div>
                        <div className="comparison-bar">
                          <div className="comparison-bar__label">Mes actual</div>
                          <div className="comparison-bar__track">
                            <div className="comparison-bar__fill comparison-bar__fill--current" style={{
                              width: `${comparativasData && comparativasData.mesAnterior > 0 ? 
                                (comparativasData.mesActual / Math.max(comparativasData.mesActual, comparativasData.mesAnterior) * 100) : 100}%`
                            }}></div>
                          </div>
                          <div className="comparison-bar__value">
                            ${comparativasData?.mesActual?.toFixed(2) || '0.00'}
                          </div>
                        </div>
                      </div>
                      <div className="comparison-metrics">
                        <div className="comparison-metric">
                          <div className="comparison-metric__icon">
                            <i className={`fas ${comparativasData?.mejora >= 0 ? 'fa-arrow-up' : 'fa-arrow-down'}`}></i>
                          </div>
                          <div className="comparison-metric__info">
                            <span className={`comparison-metric__value ${comparativasData?.mejora >= 0 ? 'comparison-metric__value--positive' : ''}`}>
                              {comparativasData?.mejora >= 0 ? '+' : ''}{comparativasData?.mejora?.toFixed(1) || 0}%
                            </span>
                            <span className="comparison-metric__label">de variación</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="comparison-card">
                    <div className="comparison-card__header">
                      <h4 className="comparison-card__title">
                        <i className="fas fa-users"></i>
                        Comparación por Grupos
                      </h4>
                    </div>
                    <div className="comparison-card__content">
                      <div className="group-rankings">
                        {comparativasData?.ranking?.slice(0, 3).map((grupo, index) => (
                          <div key={index} className="group-ranking">
                            <div className="group-ranking__position">
                              <span className={`position-badge position-badge--${index + 1}`}>
                                {index + 1}
                              </span>
                            </div>
                            <div className="group-ranking__info">
                              <div className="group-ranking__name">{grupo.nombre}</div>
                              <div className="group-ranking__amount">${grupo.total.toFixed(2)}</div>
                            </div>
                            <div className="group-ranking__progress">
                              <div 
                                className="group-ranking__bar"
                                style={{
                                  width: `${comparativasData?.ranking?.length > 0 ? (grupo.total / Math.max(...comparativasData.ranking.map(g => g.total))) * 100 : 0}%`
                                }}
                              ></div>
                            </div>
                          </div>
                        )) || (
                          <div className="empty-ranking">
                            <i className="fas fa-chart-bar"></i>
                            <span>No hay datos de grupos disponibles</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {vistaActiva === 'categorias' && (
            <div className="report-section report-section--categories">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-tags"></i>
                  Análisis por Categorías
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-layer-group"></i>
                  Distribución de gastos por categorías y tipos
                </div>
              </div>
              
              <div className="categories-analysis">
                <div className="category-distribution">
                  <div className="distribution-chart">
                    <div className="chart-container">
                      <div className="pie-chart">
                        <div className="pie-slice pie-slice--food" style={{
                          '--percentage': '35%',
                          '--rotation': '0deg'
                        }}></div>
                        <div className="pie-slice pie-slice--transport" style={{
                          '--percentage': '25%',
                          '--rotation': '126deg'
                        }}></div>
                        <div className="pie-slice pie-slice--entertainment" style={{
                          '--percentage': '20%',
                          '--rotation': '216deg'
                        }}></div>
                        <div className="pie-slice pie-slice--others" style={{
                          '--percentage': '20%',
                          '--rotation': '288deg'
                        }}></div>
                      </div>
                      <div className="chart-center">
                        <div className="chart-total">
                          <span className="chart-total__value">
                            ${categoriasData?.total?.toFixed(0) || '0'}
                          </span>
                          <span className="chart-total__label">Total</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="category-legend">
                    <div className="legend-items">
                      <div className="legend-item">
                        <div className="legend-color legend-color--food"></div>
                        <div className="legend-info">
                          <span className="legend-name">Comida</span>
                          <span className="legend-percentage">{categoriasData?.distribucion?.Comida?.porcentaje?.toFixed(1) || 0}%</span>
                        </div>
                      </div>
                      <div className="legend-item">
                        <div className="legend-color legend-color--transport"></div>
                        <div className="legend-info">
                          <span className="legend-name">Transporte</span>
                          <span className="legend-percentage">{categoriasData?.distribucion?.Transporte?.porcentaje?.toFixed(1) || 0}%</span>
                        </div>
                      </div>
                      <div className="legend-item">
                        <div className="legend-color legend-color--entertainment"></div>
                        <div className="legend-info">
                          <span className="legend-name">Entretenimiento</span>
                          <span className="legend-percentage">{categoriasData?.distribucion?.Entretenimiento?.porcentaje?.toFixed(1) || 0}%</span>
                        </div>
                      </div>
                      <div className="legend-item">
                        <div className="legend-color legend-color--others"></div>
                        <div className="legend-info">
                          <span className="legend-name">Otros</span>
                          <span className="legend-percentage">{categoriasData?.distribucion?.Otros?.porcentaje?.toFixed(1) || 0}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="category-details">
                  <div className="category-cards">
                    <div className="category-card category-card--food">
                      <div className="category-card__header">
                        <div className="category-card__icon">
                          <i className="fas fa-utensils"></i>
                        </div>
                        <h4 className="category-card__title">Comida</h4>
                      </div>
                      <div className="category-card__stats">
                        <div className="category-stat">
                          <span className="category-stat__value">
                            ${categoriasData?.distribucion?.Comida?.total?.toFixed(2) || '0.00'}
                          </span>
                          <span className="category-stat__label">Total gastado</span>
                        </div>
                        <div className="category-stat">
                          <span className="category-stat__value">
                            {categoriasData?.distribucion?.Comida?.gastos || 0}
                          </span>
                          <span className="category-stat__label">Transacciones</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="category-card category-card--transport">
                      <div className="category-card__header">
                        <div className="category-card__icon">
                          <i className="fas fa-car"></i>
                        </div>
                        <h4 className="category-card__title">Transporte</h4>
                      </div>
                      <div className="category-card__stats">
                        <div className="category-stat">
                          <span className="category-stat__value">
                            ${categoriasData?.distribucion?.Transporte?.total?.toFixed(2) || '0.00'}
                          </span>
                          <span className="category-stat__label">Total gastado</span>
                        </div>
                        <div className="category-stat">
                          <span className="category-stat__value">
                            {categoriasData?.distribucion?.Transporte?.gastos || 0}
                          </span>
                          <span className="category-stat__label">Transacciones</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="category-card category-card--entertainment">
                      <div className="category-card__header">
                        <div className="category-card__icon">
                          <i className="fas fa-gamepad"></i>
                        </div>
                        <h4 className="category-card__title">Entretenimiento</h4>
                      </div>
                      <div className="category-card__stats">
                        <div className="category-stat">
                          <span className="category-stat__value">
                            ${categoriasData?.distribucion?.Entretenimiento?.total?.toFixed(2) || '0.00'}
                          </span>
                          <span className="category-stat__label">Total gastado</span>
                        </div>
                        <div className="category-stat">
                          <span className="category-stat__value">
                            {categoriasData?.distribucion?.Entretenimiento?.gastos || 0}
                          </span>
                          <span className="category-stat__label">Transacciones</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {vistaActiva === 'estadisticas' && (
            <div className="report-section report-section--advanced-stats">
              <div className="report-section__header">
                <h3 className="report-section__title">
                  <i className="fas fa-calculator"></i>
                  Estadísticas Avanzadas
                </h3>
                <div className="report-section__subtitle">
                  <i className="fas fa-chart-area"></i>
                  Métricas profundas y análisis predictivo
                </div>
              </div>
              
              <div className="advanced-stats">
                <div className="stats-grid">
                  <div className="stat-widget stat-widget--kpi">
                    <div className="stat-widget__header">
                      <h4 className="stat-widget__title">
                        <i className="fas fa-bullseye"></i>
                        KPIs Principales
                      </h4>
                    </div>
                    <div className="stat-widget__content">
                      <div className="kpi-metrics">
                        <div className="kpi-metric">
                          <div className="kpi-metric__icon">
                            <i className="fas fa-coins"></i>
                          </div>
                          <div className="kpi-metric__info">
                            <div className="kpi-metric__value">
                              ${estadisticasAvanzadas?.kpis?.promedioDiario?.toFixed(2) || '0.00'}
                            </div>
                            <div className="kpi-metric__label">Promedio Diario</div>
                          </div>
                          <div className="kpi-metric__trend kpi-metric__trend--up">
                            <i className="fas fa-arrow-up"></i> +5.2%
                          </div>
                        </div>
                        
                        <div className="kpi-metric">
                          <div className="kpi-metric__icon">
                            <i className="fas fa-percentage"></i>
                          </div>
                          <div className="kpi-metric__info">
                            <div className="kpi-metric__value">{estadisticasAvanzadas?.kpis?.tasaPago?.toFixed(1) || 0}%</div>
                            <div className="kpi-metric__label">Tasa de Pago</div>
                          </div>
                          <div className="kpi-metric__trend kpi-metric__trend--up">
                            <i className="fas fa-arrow-up"></i> +12%
                          </div>
                        </div>
                        
                        <div className="kpi-metric">
                          <div className="kpi-metric__icon">
                            <i className="fas fa-user-friends"></i>
                          </div>
                          <div className="kpi-metric__info">
                            <div className="kpi-metric__value">
                              ${estadisticasAvanzadas?.kpis?.gastoPorPersona?.toFixed(2) || '0.00'}
                            </div>
                            <div className="kpi-metric__label">Por Persona</div>
                          </div>
                          <div className="kpi-metric__trend kpi-metric__trend--down">
                            <i className="fas fa-arrow-down"></i> -2.1%
                          </div>
                        </div>
                        
                        <div className="kpi-metric">
                          <div className="kpi-metric__icon">
                            <i className="fas fa-hashtag"></i>
                          </div>
                          <div className="kpi-metric__info">
                            <div className="kpi-metric__value">
                              {estadisticasAvanzadas?.kpis?.totalGastos || 0}
                            </div>
                            <div className="kpi-metric__label">Total Gastos</div>
                          </div>
                          <div className="kpi-metric__trend kpi-metric__trend--up">
                            <i className="fas fa-arrow-up"></i> +8
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="stat-widget stat-widget--forecast">
                    <div className="stat-widget__header">
                      <h4 className="stat-widget__title">
                        <i className="fas fa-crystal-ball"></i>
                        Pronóstico del Mes
                      </h4>
                    </div>
                    <div className="stat-widget__content">
                      <div className="forecast-chart">
                        <div className="forecast-bars">
                          <div className="forecast-bar">
                            <div className="forecast-bar__fill" style={{height: '60%'}}></div>
                            <div className="forecast-bar__label">Sem 1</div>
                          </div>
                          <div className="forecast-bar">
                            <div className="forecast-bar__fill" style={{height: '75%'}}></div>
                            <div className="forecast-bar__label">Sem 2</div>
                          </div>
                          <div className="forecast-bar">
                            <div className="forecast-bar__fill" style={{height: '85%'}}></div>
                            <div className="forecast-bar__label">Sem 3</div>
                          </div>
                          <div className="forecast-bar forecast-bar--predicted">
                            <div className="forecast-bar__fill forecast-bar__fill--predicted" style={{height: '90%'}}></div>
                            <div className="forecast-bar__label">Sem 4</div>
                          </div>
                        </div>
                      </div>
                      <div className="forecast-summary">
                        <div className="forecast-item">
                          <span className="forecast-label">Proyección mes:</span>
                          <span className="forecast-value">
                            ${estadisticasAvanzadas?.pronostico?.estimadoMes?.toFixed(2) || '0.00'}
                          </span>
                        </div>
                        <div className="forecast-item">
                          <span className="forecast-label">Confianza:</span>
                          <span className="forecast-confidence">{estadisticasAvanzadas?.pronostico?.confianza?.toFixed(0) || 0}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="stat-widget stat-widget--insights">
                    <div className="stat-widget__header">
                      <h4 className="stat-widget__title">
                        <i className="fas fa-lightbulb"></i>
                        Insights Inteligentes
                      </h4>
                    </div>
                    <div className="stat-widget__content">
                      <div className="insights-list">
                        {estadisticasAvanzadas?.insights?.map((insight, index) => (
                          <div key={index} className={`insight-item insight-item--${insight.tipo}`}>
                            <div className="insight-item__icon">
                              <i className={`fas ${
                                insight.tipo === 'positive' ? 'fa-check-circle' :
                                insight.tipo === 'warning' ? 'fa-exclamation-triangle' :
                                'fa-info-circle'
                              }`}></i>
                            </div>
                            <div className="insight-item__content">
                              <div className="insight-item__title">{insight.titulo}</div>
                              <div className="insight-item__description">
                                {insight.descripcion}
                              </div>
                            </div>
                          </div>
                        )) || (
                          <div className="insight-item insight-item--info">
                            <div className="insight-item__icon">
                              <i className="fas fa-chart-line"></i>
                            </div>
                            <div className="insight-item__content">
                              <div className="insight-item__title">Análisis en progreso</div>
                              <div className="insight-item__description">
                                Recopilando datos para generar insights personalizados
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reportes;