import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gastosService, pagosService } from '../services/api';

const PagarGasto = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  
  const [gasto, setGasto] = useState(null);
  const [miParticipacion, setMiParticipacion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  
  const [datosPago, setDatosPago] = useState({
    numero_referencia: '',
    notas: ''
  });

  const cargarDatosGasto = useCallback(async () => {
    try {
      setCargando(true);
      const response = await gastosService.obtenerGasto(id);
      
      setGasto(response.data.gasto);
      
      // Encontrar mi participación
      const miPart = response.data.participantes.find(p => p.usuario_id === usuario.id);
      setMiParticipacion(miPart);
      
      // Verificar que puedo pagar
      if (!miPart) {
        setError('No tienes participación en este gasto');
        return;
      }
      
      if (miPart.pagado) {
        setError('Ya has pagado tu parte de este gasto');
        return;
      }
      
    } catch (error) {
      setError('Error al cargar el gasto');
      console.error('Error:', error);
    } finally {
      setCargando(false);
    }
  }, [id, usuario.id]);

  useEffect(() => {
    cargarDatosGasto();
  }, [cargarDatosGasto]);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setDatosPago(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    
    if (!datosPago.numero_referencia.trim()) {
      setError('El número de referencia es obligatorio');
      return;
    }
    
    try {
      setEnviando(true);
      setError('');
      
      await pagosService.crearPago(miParticipacion.id, {
        monto: miParticipacion.monto_asignado,
        numero_referencia: datosPago.numero_referencia,
        notas: datosPago.notas
      });
      
      setMensaje('¡Pago registrado exitosamente! Esperando confirmación del administrador del grupo.');
      
      // Redirigir después de 3 segundos
      setTimeout(() => {
        navigate(`/gastos/${id}`);
      }, 3000);
      
    } catch (error) {
      setError(error.response?.data?.error || 'Error al registrar el pago');
      console.error('Error:', error);
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) {
    return (
      <div>
        <div></div>
      </div>
    );
  }

  if (error && !gasto) {
    return (
      <div>
        <div>
          <div>
            <div><i className="fas fa-exclamation-triangle"></i></div>
            <h1>Error</h1>
            <p>{error}</p>
            <button
              onClick={() => navigate('/gastos')}
            >
              Volver a Mis Gastos
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mensaje) {
    return (
      <div>
        <div>
          <div>
            <div><i className="fas fa-check-circle"></i></div>
            <h1>¡Éxito!</h1>
            <p>{mensaje}</p>
            <p>Serás redirigido automáticamente...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div>
        <div>
          <div>
            <div>
              <h1>Realizar Pago</h1>
              <p>Registra tu pago para este gasto</p>
            </div>
            <button
              onClick={() => navigate(`/gastos/${id}`)}
            >
              Volver al Detalle
            </button>
          </div>
        </div>
      </div>

      <div>
        {/* Mensajes */}
        {error && (
          <div>
            <div>
              <div><i className="fas fa-exclamation-triangle"></i></div>
              <div>{error}</div>
            </div>
          </div>
        )}

        <div>
          {/* Información del Gasto */}
          <div>
            <h2>Información del Gasto</h2>
            
            <div>
              <div>
                <span>Descripción:</span>
                <span>{gasto.descripcion}</span>
              </div>
              
              <div>
                <span>Monto Total:</span>
                <span>${gasto.monto}</span>
              </div>
              
              <div>
                <span>Pagado por:</span>
                <span>{gasto.pagado_por_nombre}</span>
              </div>
              
              <div>
                <span>Fecha:</span>
                <span>
                  {new Date(gasto.fecha_gasto).toLocaleDateString()}
                </span>
              </div>
              
              {gasto.categoria && (
                <div>
                  <span>Categoría:</span>
                  <span>{gasto.categoria}</span>
                </div>
              )}
            </div>

            {/* Mi Participación */}
            {miParticipacion && (
              <div>
                <h3>Tu Participación</h3>
                <div>
                  <div>
                    <span>Porcentaje:</span>
                    <span>{miParticipacion.porcentaje}%</span>
                  </div>
                  <div>
                    <span>Monto a pagar:</span>
                    <span>
                      ${miParticipacion.monto_asignado}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Formulario de Pago */}
          <div>
            <h2>Registrar Pago</h2>
            
            <form onSubmit={manejarEnvio}>
              <div>
                <label>
                  Monto a pagar
                </label>
                <div>
                  <span>$</span>
                  <input
                    type="text"
                    value={miParticipacion ? miParticipacion.monto_asignado : '0'}
                    disabled
                  />
                </div>
                <p>
                  Este monto se calcula automáticamente según tu porcentaje de participación
                </p>
              </div>

              <div>
                <label htmlFor="numero_referencia">
                  Número de Referencia *
                </label>
                <input
                  type="text"
                  id="numero_referencia"
                  name="numero_referencia"
                  value={datosPago.numero_referencia}
                  onChange={manejarCambio}
                  placeholder="Ej: Transferencia #123456, Efectivo, etc."
                  required
                />
                <p>
                  Ingresa el número de transferencia, comprobante o método de pago utilizado
                </p>
              </div>

              <div>
                <label htmlFor="notas">
                  Notas (Opcional)
                </label>
                <textarea
                  id="notas"
                  name="notas"
                  value={datosPago.notas}
                  onChange={manejarCambio}
                  placeholder="Información adicional sobre el pago..."
                  rows="3"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={enviando}
                >
                  {enviando ? (
                    <>
                      <div></div>
                      Registrando Pago...
                    </>
                  ) : (
                    `Confirmar Pago de $${miParticipacion ? miParticipacion.monto_asignado : '0'}`
                  )}
                </button>
              </div>
            </form>

            <div>
              <p>
                <strong>Importante:</strong> Una vez registrado el pago, este quedará pendiente de confirmación 
                por parte del administrador del grupo. Recibirás una notificación cuando sea confirmado.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PagarGasto;