import { useEffect } from 'react'
import './ProgresoCargaDocumento.css'

const textos = {
  preparando: 'Preparando carga...',
  subiendo: 'Transfiriendo archivo...',
  procesando: 'Procesando e indexando...',
  completado: 'Carga completada',
  error: 'No se pudo completar la carga',
  cancelado: 'Carga cancelada',
}

const ESTADOS_FINALES = ['completado', 'error', 'cancelado']
const CIERRE_AUTOMATICO_MS = 5000

export default function ProgresoCargaDocumento({ carga, onCancelar, onCerrar }) {
  const estado = carga?.estado
  const visible = Boolean(carga?.visible)

  useEffect(() => {
    if (!visible || !ESTADOS_FINALES.includes(estado)) return
    const temporizador = window.setTimeout(() => onCerrar(), CIERRE_AUTOMATICO_MS)
    return () => window.clearTimeout(temporizador)
  }, [visible, estado, onCerrar])

  if (!visible) return null
  const activa = ['preparando', 'subiendo', 'procesando'].includes(carga.estado)
  const cancelable = ['preparando', 'subiendo'].includes(carga.estado)
  const porcentaje = carga.estado === 'completado' ? 100 : carga.porcentaje
  const indeterminado = !['subiendo', 'completado'].includes(carga.estado)
  const titulo = carga.operacion === 'nueva-version' ? 'Subiendo nueva versión' : 'Subiendo documento'

  return (
    <aside className={`progreso-carga progreso-carga--${carga.estado}`} role="status" aria-live="polite">
      <div className="progreso-carga__cabecera">
        <strong>{titulo}</strong>
        {!activa && <button type="button" onClick={onCerrar} aria-label="Cerrar progreso">×</button>}
      </div>
      <span className="progreso-carga__archivo" title={carga.archivo}>{carga.archivo}</span>
      {carga.documentoNombre && <span className="progreso-carga__destino">Documento: {carga.documentoNombre}</span>}
      <div
        className={`progreso-carga__barra ${indeterminado ? 'progreso-carga__barra--indeterminado' : ''}`}
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={indeterminado ? undefined : porcentaje}
      >
        <div className="progreso-carga__relleno" style={{ width: indeterminado ? undefined : `${porcentaje}%` }} />
      </div>
      <strong className="progreso-carga__estado">{textos[carga.estado]}</strong>
      {carga.estado === 'completado' && <span className="progreso-carga__detalle">Versión v{carga.versionCreada} disponible</span>}
      {carga.error && <span className="progreso-carga__error">{carga.error}</span>}
      {cancelable && <button type="button" className="progreso-carga__cancelar" onClick={onCancelar}>Cancelar</button>}
    </aside>
  )
}
