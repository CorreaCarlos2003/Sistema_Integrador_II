import { useState } from 'react'
import './DocumentoAccionesMenu.css'

const IconPuntos = (p) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <circle cx="12" cy="5" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="19" r="1" />
  </svg>
)

const IconVer = (p) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const IconDescargar = (p) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <path d="M12 3v12" />
    <polyline points="7 10 12 15 17 10" />
    <path d="M5 21h14" />
  </svg>
)

const IconEliminar = (p) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  </svg>
)

export default function DocumentoAccionesMenu({ documento, onVer, onDescargar, onEliminar, align = 'right' }) {
  const [abierto, setAbierto] = useState(false)

  if (!onVer && !onDescargar && !onEliminar) return null

  return (
    <div className="documento-acciones-menu" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="documento-acciones-menu__btn"
        aria-label="Opciones del documento"
        onClick={() => setAbierto((v) => !v)}
      >
        <IconPuntos />
      </button>

      {abierto && (
        <div
          className={`documento-acciones-menu__dropdown documento-acciones-menu__dropdown--${align}`}
          onMouseLeave={() => setAbierto(false)}
        >
          {onVer && (
            <button
              type="button"
              onClick={() => {
                setAbierto(false)
                onVer(documento)
              }}
            >
              <IconVer /> Ver documento
            </button>
          )}
          {onDescargar && (
            <button
              type="button"
              onClick={() => {
                setAbierto(false)
                onDescargar(documento)
              }}
            >
              <IconDescargar /> Descargar
            </button>
          )}
          {onEliminar && (
            <button
              type="button"
              className="documento-acciones-menu__peligro"
              onClick={() => {
                setAbierto(false)
                onEliminar(documento)
              }}
            >
              <IconEliminar /> Eliminar
            </button>
          )}
        </div>
      )}
    </div>
  )
}
