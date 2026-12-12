import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { useAuth } from '@/context/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Spinner } from '@/components/ui/Display';
import LoginPage from '@/pages/LoginPage';

// Páginas cargadas bajo demanda (el login abre rápido; Recharts solo se descarga al ver gráficos)
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const MiTrabajoPage = lazy(() => import('@/pages/MiTrabajoPage'));
const ProyectosPage = lazy(() => import('@/pages/ProyectosPage'));
const ProyectoPage = lazy(() => import('@/pages/proyecto/ProyectoPage'));
const UsuariosPage = lazy(() => import('@/pages/UsuariosPage'));
const ClientesPage = lazy(() => import('@/pages/ClientesPage'));
const ServiciosPage = lazy(() => import('@/pages/ServiciosPage'));
const MensajesPage = lazy(() => import('@/pages/MensajesPage'));
const AuditoriaPage = lazy(() => import('@/pages/AuditoriaPage'));
const DocumentosPage = lazy(() => import('@/pages/DocumentosPage'));
const AyudaPage = lazy(() => import('@/pages/AyudaPage'));
const SitioPage = lazy(() => import('@/pages/SitioPage'));
const PortafolioPage = lazy(() => import('@/pages/PortafolioPage'));
const WebsPage = lazy(() => import('@/pages/WebsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const CmsPage = lazy(() => import('@/pages/CmsPage'));
const CmsEditorPage = lazy(() => import('@/pages/CmsEditorPage'));
const CmsPlantillasPage = lazy(() => import('@/pages/CmsPlantillasPage'));
const MediosPage = lazy(() => import('@/pages/MediosPage'));
const GastosEmpresaPage = lazy(() => import('@/pages/GastosEmpresaPage'));
const MiCuentaPage = lazy(() => import('@/pages/MiCuentaPage'));
const CobrosPage = lazy(() => import('@/pages/CobrosPage'));
const VencimientosPage = lazy(() => import('@/pages/VencimientosPage'));
const OportunidadesPage = lazy(() => import('@/pages/OportunidadesPage'));
const OportunidadPage = lazy(() => import('@/pages/oportunidad/OportunidadPage'));
const CotizacionesPage = lazy(() => import('@/pages/CotizacionesPage'));
const CotizacionPage = lazy(() => import('@/pages/cotizacion/CotizacionPage'));
const CapacidadPage = lazy(() => import('@/pages/empresa/CapacidadPage'));
const DocumentosEmpresaPage = lazy(() => import('@/pages/empresa/DocumentosEmpresaPage'));
const AjustesPage = lazy(() => import('@/pages/AjustesPage'));
const RecuperarContrasenaPage = lazy(() => import('@/pages/RecuperarContrasenaPage'));
const RestablecerContrasenaPage = lazy(() => import('@/pages/RestablecerContrasenaPage'));

function RequireEditor() {
  const { puedeEditarWeb } = useAuth();
  return puedeEditarWeb ? <Outlet /> : <Navigate to="/" replace />;
}

/** Exige sesión iniciada */
function RequireAuth() {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <Spinner label="Verificando sesión…" className="h-full" />;
  if (!usuario) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Solo ADMIN; el USUARIO va a sus proyectos */
function RequireAdmin() {
  const { esAdmin } = useAuth();
  return esAdmin ? <Outlet /> : <Navigate to="/" replace />;
}

/** Sin menú lateral: el editor de páginas ocupa toda la pantalla */
function PantallaCompleta() {
  return (
    <Suspense fallback={<Spinner className="h-full" />}>
      <Outlet />
    </Suspense>
  );
}

function InicioRoute() {
  const { esAdmin } = useAuth();
  return esAdmin ? <DashboardPage /> : <MiTrabajoPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/recuperar-contrasena" element={<Suspense fallback={<Spinner className="h-full" />}><RecuperarContrasenaPage /></Suspense>} />
      <Route path="/restablecer-contrasena" element={<Suspense fallback={<Spinner className="h-full" />}><RestablecerContrasenaPage /></Suspense>} />
      <Route element={<RequireAuth />}>
        <Route element={<RequireEditor />}>
          <Route element={<PantallaCompleta />}>
            <Route path="/cms/:clave" element={<CmsEditorPage />} />
          </Route>
        </Route>
        <Route element={<AppLayout />}>
          <Route index element={<InicioRoute />} />
          <Route path="/proyectos" element={<ProyectosPage />} />
          <Route path="/proyectos/:id/*" element={<ProyectoPage />} />
          <Route path="/vencimientos" element={<VencimientosPage />} />
          <Route path="/mis-documentos" element={<DocumentosPage modo="mios" />} />
          <Route path="/ayuda" element={<AyudaPage />} />
          <Route path="/mi-cuenta" element={<MiCuentaPage />} />
          <Route element={<RequireEditor />}>
            <Route path="/cms" element={<CmsPage />} />
            <Route path="/cms/plantillas" element={<CmsPlantillasPage />} />
            <Route path="/biblioteca" element={<MediosPage />} />
          </Route>
          <Route element={<RequireAdmin />}>
            <Route path="/usuarios" element={<UsuariosPage />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/gastos-empresa" element={<GastosEmpresaPage />} />
            <Route path="/oportunidades" element={<OportunidadesPage />} />
            <Route path="/oportunidades/:id" element={<OportunidadPage />} />
            <Route path="/cotizaciones" element={<CotizacionesPage />} />
            <Route path="/cotizaciones/:id" element={<CotizacionPage />} />
            <Route path="/cobros" element={<CobrosPage />} />
            <Route path="/cobranzas" element={<Navigate to="/cobros" replace />} />
            <Route path="/empresa" element={<Navigate to="/empresa/capacidad" replace />} />
            <Route path="/empresa/capacidad" element={<CapacidadPage />} />
            <Route path="/empresa/documentos" element={<DocumentosEmpresaPage />} />
            <Route path="/ajustes" element={<AjustesPage />} />
            <Route path="/configuracion" element={<Navigate to="/ajustes" replace />} />
            <Route path="/servicios" element={<ServiciosPage />} />
            <Route path="/mensajes" element={<MensajesPage />} />
            <Route path="/auditoria" element={<AuditoriaPage />} />
            <Route path="/documentos" element={<DocumentosPage modo="todos" />} />
            <Route path="/datos-empresa" element={<SitioPage />} />
            <Route path="/proyectos-realizados" element={<PortafolioPage />} />
            <Route path="/webs" element={<WebsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
