import { useEffect, useState } from 'react'
import ModalShell from '../../../components/ui/ModalShell'
import Button from '../../../components/ui/Button'
import { IconAdvertenciaTriangulo } from '../../../components/icons'
import { actorHeaders } from '../../../utils/actor'
import { formatoRelativo } from '../../../utils/tiempo'
import './AlertaDetalleModal.css'

// Configuración por tipo de alerta: qué acción individual se ofrece sobre
// cada elemento y a qué sección del sistema se puede saltar para gestionarlo.
const CONFIG_ALERTAS = {
  documentos_error: {
    titulo: 'Documentos con error de procesamiento',
    descripcion: 'Errores registrados por el procesamiento de IA en los últimos 30 días.',
    etiquetaFecha: 'Registrado',
    seccion: 'historial',
    etiquetaSeccion: 'Ver historial completo',
  },
  proyectos_inactivos: {
    titulo: 'Proyectos sin actividad',
    descripcion: 'Proyectos sin movimientos en los últimos 30 días. Puedes archivarlos para mantener limpio el listado.',
    etiquetaFecha: 'Última actividad',
    seccion: 'proyectos',
    etiquetaSeccion: 'Ir a Proyectos',
    accionItem: {
      etiqueta: 'Archivar',
      etiquetaEnCurso: 'Archivando...',
      ejecutar: (id) => enviar(`/proyectos/${id}/archivar`, { archivado: true }, 'No se pudo archivar el proyecto'),
    },
  },
  usuarios_inactivos: {
    titulo: 'Usuarios sin acceso reciente',
    descripcion: 'Cuentas habilitadas que no han ingresado en los últimos 30 días.',
    etiquetaFecha: 'Último acceso',
    sinFecha: 'Nunca ha ingresado',
    seccion: 'usuarios',
    etiquetaSeccion: 'Ir a Usuarios',
    accionItem: {
      etiqueta: 'Inhabilitar',
      etiquetaEnCurso: 'Inhabilitando...',
      ejecutar: (id) => enviar(`/usuarios/${id}/estado`, { estado: 0 }, 'No se pudo inhabilitar la cuenta'),
    },
  },
}

async function enviar(ruta, cuerpo, mensajeError) {
  const respuesta = await fetch(ruta, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...actorHeaders() },
    body: JSON.stringify(cuerpo),
  })
  if (!respuesta.ok) {
    const detalle = await respuesta.json().catch(() => null)
    throw new Error(detalle?.detail || mensajeError)
  }
}

export default function AlertaDetalleModal({ alerta, onClose, onCambio, onNavegar }) {
  const config = alerta ? CONFIG_ALERTAS[alerta.tipo] : null
  const [items, setItems] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [procesandoId, setProcesandoId] = useState(null)

  useEffect(() => {
    if (!alerta) return undefined
    let cancelado = false
    fetch(`/inicio/alertas/${alerta.tipo}`)
      .then((r) => {
        if (!r.ok) throw new Error('No se pudo cargar el detalle de la alerta')
        return r.json()
      })
      .then((data) => !cancelado && setItems(data.items || []))
      .catch((err) => !cancelado && setError(err.message))
      .finally(() => !cancelado && setCargando(false))
    return () => {
      cancelado = true
    }
  }, [alerta])

  const ejecutarAccion = async (item) => {
    setProcesandoId(item.id)
    setError('')
    try {
      await config.accionItem.ejecutar(item.id)
      setItems((actuales) => actuales.filter((i) => i.id !== item.id))
      onCambio?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setProcesandoId(null)
    }
  }

  if (!alerta || !config) return null

  return (
    <ModalShell
      open
      onClose={onClose}
      title={config.titulo}
      description={config.descripcion}
      icon={<IconAdvertenciaTriangulo />}
      busy={procesandoId !== null}
      dismissOnBackdrop
      className="alerta-detalle"
      footer={
        <>
          <Button onClick={onClose} disabled={procesandoId !== null}>Cerrar</Button>
          {onNavegar && (
            <Button variant="primary" onClick={() => onNavegar(config.seccion)} disabled={procesandoId !== null}>
              {config.etiquetaSeccion}
            </Button>
          )}
        </>
      }
    >
      {error && <p className="alerta-detalle__error" role="alert">{error}</p>}

      {cargando ? (
        <p className="alerta-detalle__vacio">Cargando...</p>
      ) : items.length ? (
        <ul className="alerta-detalle__lista">
          {items.map((item) => (
            <li key={item.id} className="alerta-detalle__fila">
              <div className="alerta-detalle__info">
                <strong>{item.titulo}</strong>
                {item.subtitulo && <span>{item.subtitulo}</span>}
                <span className="alerta-detalle__fecha">
                  {config.etiquetaFecha}:{' '}
                  {item.fecha ? formatoRelativo(new Date(item.fecha)) : config.sinFecha ?? '—'}
                </span>
              </div>
              {config.accionItem && (
                <Button
                  onClick={() => ejecutarAccion(item)}
                  disabled={procesandoId !== null}
                >
                  {procesandoId === item.id ? config.accionItem.etiquetaEnCurso : config.accionItem.etiqueta}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !error && <p className="alerta-detalle__vacio">No quedan elementos pendientes en esta alerta.</p>
      )}
    </ModalShell>
  )
}
