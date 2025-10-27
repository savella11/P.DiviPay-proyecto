import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { pagosService } from '../services/api';

const EstadoPago = ({ estado }) => {
  const getEstiloEstado = (estado) => {
    switch (estado) {
      case 'pendiente':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'completado':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'rechazado':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'cancelado':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getEstiloEstado(estado)}`}>
      {estado.charAt(0).toUpperCase() + estado.slice(1)}
    </span>
  );
};

const FormularioPago = ({ participanteId, montoMaximo, onEnviar, onCancelar }) => {
  const [formData, setFormData] = useState({
    monto: '',
    numero_referencia: '',
    notas: ''
  });
  const [enviando, setEnviando] = useState(false);

  const manejarEnvio = async (e) => {
    e.preventDefault();
    if (parseFloat(formData.monto) <= 0 || parseFloat(formData.monto) > montoMaximo) {
      alert(`El monto debe ser mayor a 0 y menor o igual a $${montoMaximo}`);
      return;
    }
    
    setEnviando(true);
    try {
      await onEnviar({
        participante_id: participanteId,
        ...formData
      });
      onCancelar();
    } catch (error) {
      console.error('Error al enviar pago:', error);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div>
      <div>
        <h3>Registrar Pago</h3>
        
        <form onSubmit={manejarEnvio}>
          <div>
            <label>
              Monto (máximo: ${montoMaximo})
            </label>
            <input
              type="number"
              step="0.01"
              max={montoMaximo}
              value={formData.monto}
              onChange={(e) => setFormData({...formData, monto: e.target.value})}
              required
            />
          </div>
          
          <div>
            <label>
              Número de Referencia
            </label>
            <input
              type="text"
              value={formData.numero_referencia}
              onChange={(e) => setFormData({...formData, numero_referencia: e.target.value})}
              placeholder="Ej: 123456789"
              required
            />
          </div>
          
          <div>
            <label>
              Notas (opcional)
            </label>
            <textarea
              value={formData.notas}
              onChange={(e) => setFormData({...formData, notas: e.target.value})}
              rows="3"
              placeholder="Información adicional..."
            />
          </div>
          
          <div>
            <button
              type="submit"
              disabled={enviando}
            >
              {enviando ? 'Enviando...' : 'Enviar Pago'}
            </button>
            <button
              type="button"
              onClick={onCancelar}
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const GestionarPagos = () => {
  const navigate = useNavigate();
  
  const [pagosEnviados, setPagosEnviados] = useState([]);
  const [pagosRecibidos, setPagosRecibidos] = useState([]);
  const [pagosPendientes, setPagosPendientes] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [vistaActiva, setVistaActiva] = useState('enviados');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [mostrarFormPago, setMostrarFormPago] = useState(false);
  const [participanteSeleccionado, setParticipanteSeleccionado] = useState(null);

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      setError('');
      
      const [
        pagosEnviadosRes,
        pagosRecibidosRes,
        pagosPendientesRes
      ] = await Promise.all([
        pagosService.obtenerPagosUsuario({ tipo: 'enviados' }),
        pagosService.obtenerPagosUsuario({ tipo: 'recibidos' }), 
        pagosService.obtenerPagosPendientes()
      ]);
      
      setPagosEnviados(pagosEnviadosRes.data.pagos || []);
      setPagosRecibidos(pagosRecibidosRes.data.pagos || []);
      setPagosPendientes(pagosPendientesRes.data.pagos_pendientes || []);
      
      // Estadísticas removidas - dashboard simplificado
      setEstadisticas({
        grupos: { total: 0 },
        gastos: { total_participando: 0, total_creados: 0 },
        pagos: { realizados: 0, recibidos: 0 },
        montos: { total_gastado: 0, total_debe: 0, total_pagado: 0, pendiente_recibir: 0 }
      });
      
    } catch (error) {
      console.error('Error al cargar pagos:', error);
      setError('Error al cargar los datos de pagos');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const confirmarPago = async (pagoId) => {
    try {
      await pagosService.confirmarPago(pagoId);
      setMensaje('Pago confirmado exitosamente');
      cargarDatos(); // Recargar datos
    } catch (error) {
      console.error('Error al confirmar pago:', error);
      setError('Error al confirmar el pago');
    }
  };

  const rechazarPago = async (pagoId, motivo) => {
    if (!motivo) {
      motivo = prompt('Ingresa el motivo del rechazo:');
      if (!motivo) return;
    }
    
    try {
      await pagosService.rechazarPago(pagoId, motivo);
      setMensaje('Pago rechazado');
      cargarDatos();
    } catch (error) {
      console.error('Error al rechazar pago:', error);
      setError('Error al rechazar el pago');
    }
  };

  const enviarPago = async (datosFormulario) => {
    try {
      await pagosService.crearPago(datosFormulario.participante_id, datosFormulario);
      setMensaje('Pago enviado exitosamente');
      cargarDatos();
    } catch (error) {
      console.error('Error al enviar pago:', error);
      setError('Error al enviar el pago');
      throw error;
    }
  };

  // Función para abrir formulario de pago (disponible para uso futuro)
  // const abrirFormularioPago = (participante) => {
  //   setParticipanteSeleccionado(participante);
  //   setMostrarFormPago(true);
  // };

  if (cargando) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">Cargando gestión de pagos...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Gestión de Pagos</h1>
              <p className="text-gray-600">Administra todos tus pagos y confirmaciones</p>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
            >
              Volver al Dashboard
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Mensajes */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            <p>{error}</p>
            <button
              onClick={() => setError('')}
              className="ml-2 text-red-900 hover:text-red-700 underline"
            >
              Cerrar
            </button>
          </div>
        )}
        
        {mensaje && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
            <p>{mensaje}</p>
            <button
              onClick={() => setMensaje('')}
              className="ml-2 text-green-900 hover:text-green-700 underline"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Estadísticas rápidas */}
        {estadisticas && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <div className="text-3xl mr-4"><i className="fas fa-money-bill-wave"></i></div>
                <div>
                  <p className="text-gray-600 text-sm">Total Pagado</p>
                  <p className="text-2xl font-bold text-green-600">
                    ${(estadisticas.montos?.total_pagado || 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <div className="text-3xl mr-4"><i className="fas fa-clock"></i></div>
                <div>
                  <p className="text-gray-600 text-sm">Pendiente Pagar</p>
                  <p className="text-2xl font-bold text-red-600">
                    ${(estadisticas.montos?.total_debe || 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <div className="text-3xl mr-4">📩</div>
                <div>
                  <p className="text-gray-600 text-sm">Por Recibir</p>
                  <p className="text-2xl font-bold text-blue-600">
                    ${(estadisticas.montos?.pendiente_recibir || 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <div className="text-3xl mr-4"><i className="fas fa-chart-bar"></i></div>
                <div>
                  <p className="text-gray-600 text-sm">Pagos Realizados</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {estadisticas.pagos?.realizados || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navegación de pestañas */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <nav className="flex space-x-0">
            {[
              { id: 'enviados', label: 'Pagos Enviados', count: pagosEnviados.length },
              { id: 'recibidos', label: 'Pagos Recibidos', count: pagosRecibidos.length },
              { id: 'pendientes', label: 'Pendientes Confirmación', count: pagosPendientes.length }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setVistaActiva(tab.id)}
                className={`flex-1 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  vistaActiva === tab.id
                    ? 'border-blue-500 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </nav>
        </div>

        {/* Contenido de las pestañas */}
        <div className="bg-white rounded-lg shadow-md p-6">
          {vistaActiva === 'enviados' && (
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-6">Pagos que has enviado</h3>
              {pagosEnviados.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No has enviado ningún pago</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Fecha
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Gasto
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Monto
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Estado
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Referencia
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {pagosEnviados.map(pago => (
                        <tr key={pago.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {new Date(pago.fecha_pago).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {pago.gasto_descripcion}
                              </div>
                              <div className="text-sm text-gray-500">
                                {pago.grupo_nombre}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            ${pago.monto.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <EstadoPago estado={pago.estado} />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {pago.numero_referencia}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {vistaActiva === 'recibidos' && (
            <div>
              <h3>Pagos que has recibido</h3>
              {pagosRecibidos.length === 0 ? (
                <p>No has recibido ningún pago</p>
              ) : (
                <div>
                  <table>
                    <thead>
                      <tr>
                        <th>
                          Fecha
                        </th>
                        <th>
                          De
                        </th>
                        <th>
                          Gasto
                        </th>
                        <th>
                          Monto
                        </th>
                        <th>
                          Estado
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagosRecibidos.map(pago => (
                        <tr key={pago.id}>
                          <td>
                            {new Date(pago.fecha_pago).toLocaleDateString()}
                          </td>
                          <td>
                            {pago.usuario_nombre}
                          </td>
                          <td>
                            <div>
                              <div>
                                {pago.gasto_descripcion}
                              </div>
                              <div>
                                {pago.grupo_nombre}
                              </div>
                            </div>
                          </td>
                          <td>
                            ${pago.monto.toFixed(2)}
                          </td>
                          <td>
                            <EstadoPago estado={pago.estado} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {vistaActiva === 'pendientes' && (
            <div>
              <h3>
                Pagos pendientes de tu confirmación
              </h3>
              {pagosPendientes.length === 0 ? (
                <p>
                  No tienes pagos pendientes de confirmación
                </p>
              ) : (
                <div>
                  {pagosPendientes.map(pago => (
                    <div key={pago.id}>
                      <div>
                        <div>
                          <div>
                            <div>
                              <h4>
                                {pago.usuario_info?.primer_nombre} {pago.usuario_info?.primer_apellido}
                              </h4>
                              <p>
                                {pago.gasto_info?.descripcion} • {pago.gasto_info?.grupo_nombre}
                              </p>
                              <p>
                                ${pago.monto.toFixed(2)}
                              </p>
                              {pago.numero_referencia && (
                                <p>
                                  Ref: {pago.numero_referencia}
                                </p>
                              )}
                              {pago.notas && (
                                <p>
                                  Notas: {pago.notas}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                        <div>
                          <button
                            onClick={() => confirmarPago(pago.id)}
                          >
                            Confirmar
                          </button>
                          <button
                            onClick={() => rechazarPago(pago.id)}
                          >
                            Rechazar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de formulario de pago */}
      {mostrarFormPago && participanteSeleccionado && (
        <FormularioPago
          participanteId={participanteSeleccionado.id}
          montoMaximo={participanteSeleccionado.monto_debe}
          onEnviar={enviarPago}
          onCancelar={() => {
            setMostrarFormPago(false);
            setParticipanteSeleccionado(null);
          }}
        />
      )}
    </div>
  );
};

export default GestionarPagos;