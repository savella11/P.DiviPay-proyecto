import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Componentes principales
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Estilos globales
import './assets/Colores.css';
import './App.css';

// Componentes de páginas
import Login from './pages/Login';
import Registro from './pages/Registro';
import VerificarCodigo from './pages/VerificarCodigo';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsuarios from './pages/AdminUsuarios';
import AdminGrupos from './pages/AdminGrupos';
import AdminGastos from './pages/AdminGastos';
import AdminPagos from './pages/AdminPagos';
import AdminInvitaciones from './pages/AdminInvitaciones';
import Grupos from './pages/Grupos';
import CrearGrupo from './pages/CrearGrupo';
import UnirseGrupo from './pages/UnirseGrupo';
import Gastos from './pages/Gastos';
import CrearGasto from './pages/CrearGasto';
import DetalleGrupo from './pages/DetalleGrupo';
import DetalleGasto from './pages/DetalleGasto';
import EditarGrupo from './pages/EditarGrupo';
import EditarGasto from './pages/EditarGasto';
import Pagos from './pages/Pagos';
import Perfil from './pages/Perfil';
import Invitaciones from './pages/Invitaciones';
import GestionarPagos from './pages/GestionarPagos';
import Notificaciones from './pages/Notificaciones';
import Reportes from './pages/Reportes';
import PagarGasto from './pages/PagarGasto';

// Componente para rutas protegidas
const RutaProtegida = ({ children, requiereAdmin = false }) => {
  const { estaAutenticado, esAdmin, cargando } = useAuth();

  if (cargando) {
    return <div>Cargando...</div>;
  }

  if (!estaAutenticado()) {
    return <Navigate to="/login" replace />;
  }

  if (requiereAdmin && !esAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Componente para rutas públicas (solo cuando no está autenticado)
const RutaPublica = ({ children }) => {
  const { estaAutenticado, esAdmin, cargando } = useAuth();

  if (cargando) {
    return <div>Cargando...</div>;
  }

  if (estaAutenticado()) {
    // Redirigir según el rol
    if (esAdmin()) {
      return <Navigate to="/admin/dashboard" replace />;
    } else {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

// Componente para mostrar navbar y sidebar solo cuando está autenticado
const LayoutConNavbar = ({ children }) => {
  const { estaAutenticado, esAdmin } = useAuth();
  const location = useLocation();
  
  if (estaAutenticado()) {
    const esRutaAdmin = location.pathname.startsWith('/admin');
    const esAdminUsuario = esAdmin();
    
    return (
      <>
        <Navbar />
        <Sidebar />
        <main 
          className="app__main" 
          data-admin={esRutaAdmin && esAdminUsuario ? "true" : "false"}
          data-admin-collapsed={esRutaAdmin && esAdminUsuario ? "true" : "false"}
        >
          {children}
        </main>
      </>
    );
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app"> 
          <LayoutConNavbar>
            <Routes>
            {/* Rutas públicas */}
            <Route 
              path="/login" 
              element={
                <RutaPublica>
                  <Login />
                </RutaPublica>
              } 
            />
            <Route 
              path="/registro" 
              element={
                <RutaPublica>
                  <Registro />
                </RutaPublica>
              } 
            />
            <Route 
              path="/verificar-codigo" 
              element={
                <RutaPublica>
                  <VerificarCodigo />
                </RutaPublica>
              } 
            />

            {/* Rutas protegidas para usuarios */}
            <Route 
              path="/dashboard" 
              element={
                <RutaProtegida>
                  <Dashboard />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/grupos" 
              element={
                <RutaProtegida>
                  <Grupos />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/grupos/crear" 
              element={
                <RutaProtegida>
                  <CrearGrupo />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/grupos/unirse" 
              element={
                <RutaProtegida>
                  <UnirseGrupo />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/gastos" 
              element={
                <RutaProtegida>
                  <Gastos />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/gastos/crear" 
              element={
                <RutaProtegida>
                  <CrearGasto />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/grupos/nuevo" 
              element={
                <RutaProtegida>
                  <CrearGrupo />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/grupos/:id" 
              element={
                <RutaProtegida>
                  <DetalleGrupo />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/grupos/:id/editar" 
              element={
                <RutaProtegida>
                  <EditarGrupo />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/grupos/:id/invitaciones" 
              element={
                <RutaProtegida>
                  <Invitaciones />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/gastos/nuevo" 
              element={
                <RutaProtegida>
                  <CrearGasto />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/gastos/:id" 
              element={
                <RutaProtegida>
                  <DetalleGasto />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/gastos/:id/editar" 
              element={
                <RutaProtegida>
                  <EditarGasto />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/gastos/:id/pagar" 
              element={
                <RutaProtegida>
                  <PagarGasto />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/pagos" 
              element={
                <RutaProtegida>
                  <Pagos />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/perfil" 
              element={
                <RutaProtegida>
                  <Perfil />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/invitaciones" 
              element={
                <RutaProtegida>
                  <Invitaciones />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/gastos/:gastoId/pagos" 
              element={
                <RutaProtegida>
                  <GestionarPagos />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/notificaciones" 
              element={
                <RutaProtegida>
                  <Notificaciones />
                </RutaProtegida>
              } 
            />
            <Route 
              path="/reportes" 
              element={
                <RutaProtegida>
                  <Reportes />
                </RutaProtegida>
              } 
            />

            {/* Rutas protegidas para administradores */}
            <Route 
              path="/admin/dashboard" 
              element={
                <RutaProtegida requiereAdmin={true}>
                  <AdminDashboard />
                </RutaProtegida>
              } 
            />
            
            <Route 
              path="/admin/usuarios" 
              element={
                <RutaProtegida requiereAdmin={true}>
                  <AdminUsuarios />
                </RutaProtegida>
              } 
            />
            
            <Route 
              path="/admin/grupos" 
              element={
                <RutaProtegida requiereAdmin={true}>
                  <AdminGrupos />
                </RutaProtegida>
              } 
            />
            
            <Route 
              path="/admin/gastos" 
              element={
                <RutaProtegida requiereAdmin={true}>
                  <AdminGastos />
                </RutaProtegida>
              } 
            />
            
            <Route 
              path="/admin/pagos" 
              element={
                <RutaProtegida requiereAdmin={true}>
                  <AdminPagos />
                </RutaProtegida>
              } 
            />
            
            <Route 
              path="/admin/invitaciones" 
              element={
                <RutaProtegida requiereAdmin={true}>
                  <AdminInvitaciones />
                </RutaProtegida>
              } 
            />

            {/* Redirección de /admin a /admin/dashboard */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

            {/* Ruta por defecto */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            
            {/* Ruta 404 */}
            <Route path="*" element={<div>Página no encontrada</div>} />
            </Routes>
          </LayoutConNavbar>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
