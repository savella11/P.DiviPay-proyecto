import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  // Verificar si hay un usuario autenticado al cargar la aplicación
  useEffect(() => {
    const verificarAutenticacion = async () => {
      const tokenGuardado = localStorage.getItem('token');
      const usuarioGuardado = localStorage.getItem('usuario');

      if (tokenGuardado && usuarioGuardado) {
        try {
          setToken(tokenGuardado);
          const usuarioData = JSON.parse(usuarioGuardado);
          setUsuario(usuarioData);
          
          // Verificar que el token sigue siendo válido haciendo una llamada simple
          try {
            const response = await authService.obtenerPerfil();
            setUsuario(response.data.usuario);
          } catch (error) {
            console.log('Token expirado o inválido, cerrando sesión');
            // Token inválido, limpiar datos
            cerrarSesion();
          }
        } catch (error) {
          console.log('Error al parsear datos del usuario guardado');
          // Datos corruptos, limpiar
          cerrarSesion();
        }
      }
      setCargando(false);
    };

    verificarAutenticacion();
  }, []);

  const iniciarSesion = (datosUsuario, tokenUsuario) => {
    setUsuario(datosUsuario);
    setToken(tokenUsuario);
    localStorage.setItem('token', tokenUsuario);
    localStorage.setItem('usuario', JSON.stringify(datosUsuario));
  };

  const cerrarSesion = () => {
    setUsuario(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  };

  const actualizarUsuario = (usuarioActualizado) => {
    setUsuario(usuarioActualizado);
    localStorage.setItem('usuario', JSON.stringify(usuarioActualizado));
  };

  const estaAutenticado = () => {
    return !!token && !!usuario;
  };

  const esAdmin = () => {
    return usuario?.rol === 'admin';
  };

  const value = {
    usuario,
    token,
    cargando,
    iniciarSesion,
    cerrarSesion,
    actualizarUsuario,
    estaAutenticado,
    esAdmin,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;