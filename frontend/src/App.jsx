import { lazy, Suspense, useEffect, useState } from "react";
import Login from "./pages/Login/Login";
import { obtenerSeccionesPermitidas } from "./pages/Admin/secciones";

// Cada pantalla se descarga solo cuando el usuario la abre, en lugar de
// enviar todo el sistema (gráficos, chat, etc.) en la carga inicial.
const AdminLayout = lazy(() => import("./pages/Admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/Admin/Dashboard"));
const InicioUsuario = lazy(() => import("./pages/Usuario/InicioUsuario"));
const Usuarios = lazy(() => import("./pages/Admin/Usuarios"));
const RolesPermisos = lazy(() => import("./pages/Admin/RolesPermisos"));
const Historial = lazy(() => import("./pages/Admin/Historial"));
const Reportes = lazy(() => import("./pages/Admin/Reportes"));
const Proyectos = lazy(() => import("./pages/Proyectos/Proyectos"));

function CargandoPantalla() {
  return (
    <p role="status" style={{ padding: "48px 20px", textAlign: "center", color: "var(--color-text-muted)" }}>
      Cargando...
    </p>
  );
}
import "./pages/Login/Login.css";
import { leerRuta, escribirRuta } from "./utils/ruta";

function Proximamente() {
  return (
    <div
      style={{ textAlign: "center", padding: "80px 20px", color: "var(--color-text-muted)" }}
    >
      <p style={{ margin: 0 }}>
        Esta sección aún no tiene pantalla diseñada. Próximamente.
      </p>
    </div>
  );
}

const SESION_STORAGE_KEY = "sesion";

function cargarSesionGuardada() {
  try {
    const guardada = localStorage.getItem(SESION_STORAGE_KEY);
    return guardada ? JSON.parse(guardada) : null;
  } catch {
    return null;
  }
}

// La sección activa se guarda en el hash de la URL (#proyectos, #usuarios...)
// para que al recargar la página el usuario permanezca en el mismo módulo.
// Los segmentos siguientes (#proyectos/13/chat) los gestiona cada módulo.
function leerSeccionDeUrl() {
  return leerRuta()[0] || "inicio";
}

function App() {
  const [sesion, setSesion] = useState(cargarSesionGuardada);
  const [seccion, setSeccion] = useState(leerSeccionDeUrl);

  useEffect(() => {
    // Solo se reescribe la URL si cambió el módulo, para no perder la
    // sub-ruta interna (p. ej. el proyecto abierto) al recargar.
    if (leerSeccionDeUrl() !== seccion) {
      escribirRuta(seccion === "inicio" ? [] : [seccion]);
    }
  }, [seccion]);

  useEffect(() => {
    const sincronizar = () => setSeccion(leerSeccionDeUrl());
    window.addEventListener("popstate", sincronizar);
    return () => window.removeEventListener("popstate", sincronizar);
  }, []);

  useEffect(() => {
    if (sesion) {
      localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify(sesion));
    } else {
      localStorage.removeItem(SESION_STORAGE_KEY);
    }
  }, [sesion]);

  useEffect(() => {
    if (!sesion?.id) return undefined;

    const enviarLatido = () => {
      fetch(`/usuarios/${sesion.id}/actividad`, { method: "POST" }).catch(() => {});
    };

    enviarLatido();
    const intervalo = setInterval(enviarLatido, 60000);
    return () => clearInterval(intervalo);
  }, [sesion?.id]);

  const cerrarSesion = () => {
    setSesion(null);
    setSeccion("inicio");
  };

  if (!sesion) {
    return <Login onLoginExitoso={setSesion} />;
  }

  const seccionesPermitidas = obtenerSeccionesPermitidas(sesion.rol);
  const seccionActiva = seccionesPermitidas.includes(seccion) ? seccion : "inicio";

  return (
    <Suspense fallback={<CargandoPantalla />}>
    <AdminLayout
      activo={seccionActiva}
      onNavegar={setSeccion}
      sesion={sesion}
      onCerrarSesion={cerrarSesion}
      pilotoVisual={seccionActiva === "inicio" || seccionActiva === "proyectos" || seccionActiva === "usuarios" || seccionActiva === "roles" || seccionActiva === "historial" || seccionActiva === "reportes"}
    >
      <Suspense fallback={<CargandoPantalla />}>
      {seccionActiva === "inicio" ? (
        sesion.rol === "Administrador" ? (
          <Dashboard sesion={sesion} onNavegar={setSeccion} />
        ) : (
          <InicioUsuario sesion={sesion} />
        )
      ) : seccionActiva === "proyectos" ? (
        <Proyectos sesion={sesion} />
      ) : seccionActiva === "usuarios" ? (
        <Usuarios sesion={sesion} />
      ) : seccionActiva === "roles" ? (
        <RolesPermisos sesion={sesion} />
      ) : seccionActiva === "historial" ? (
        <Historial sesion={sesion} />
      ) : seccionActiva === "reportes" ? (
        <Reportes sesion={sesion} />
      ) : (
        <Proximamente />
      )}
      </Suspense>
    </AdminLayout>
    </Suspense>
  );
}

export default App;
