import { useState } from 'react'
import './ModalNuevoProyecto.css'

function formatFechaLimite(fechaStr) {
  if (!fechaStr) return ''
  // fecha_fin llega como "YYYY-MM-DD"; se parsea en UTC para evitar que el
  // huso horario local recorra el día al mostrarlo.
  const [anio, mes, dia] = fechaStr.split('-').map(Number)
  const fecha = new Date(Date.UTC(anio, mes - 1, dia))
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(fecha)
}

export default function ProyectoFinalizadoModal({
  proyecto,
  puedeAmpliar,
  ampliando,
  error,
  onCerrar,
  onAmpliar,
  onEntrarSinAmpliar,
}) {
  const [modo, setModo] = useState('elegir') // 'elegir' | 'formulario'
  const [dias, setDias] = useState(7)

  if (!proyecto) return null

  const confirmarAmpliar = (evento) => {
    evento.preventDefault()
    const valor = Number(dias)
    if (!valor || valor <= 0) return
    onAmpliar(valor)
  }

  return (
    <div className="modal-overlay" onClick={() => !ampliando && onCerrar()}>
      <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Proyecto finalizado</h2>
          <button className="modal-close" onClick={onCerrar} disabled={ampliando}>&times;</button>
        </div>

        <p>
          El proyecto <strong>{proyecto.nombre}</strong> finalizó
          {proyecto.fecha_fin && (
            <> el <strong>{formatFechaLimite(proyecto.fecha_fin)}</strong></>
          )}{' '}
          al vencer su fecha límite.
        </p>

        {!puedeAmpliar && (
          <>
            <p>Ya no es posible ingresar a su contenido. Si consideras que esto es un error, comunícate con el Jefe de Proyecto o un Administrador.</p>
            <div className="modal-footer modal-footer--centrado">
              <button type="button" className="btn-submit" onClick={onCerrar}>
                Entendido
              </button>
            </div>
          </>
        )}

        {puedeAmpliar && modo === 'elegir' && (
          <>
            <p>¿Deseas ampliar la entrega para reactivar el proyecto, o entrar sin hacer cambios?</p>
            <div className="modal-footer">
              <button type="button" className="btn-cancel" onClick={onEntrarSinAmpliar}>
                No, entrar sin ampliar
              </button>
              <button type="button" className="btn-submit" onClick={() => setModo('formulario')}>
                Sí, ampliar entrega
              </button>
            </div>
          </>
        )}

        {puedeAmpliar && modo === 'formulario' && (
          <form onSubmit={confirmarAmpliar}>
            {error && <div className="modal-error">{error}</div>}
            <div className="form-group">
              <label htmlFor="dias-ampliar">Días adicionales</label>
              <input
                id="dias-ampliar"
                type="number"
                min="1"
                max="365"
                value={dias}
                onChange={(evento) => setDias(evento.target.value)}
                disabled={ampliando}
                required
              />
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-cancel" onClick={() => setModo('elegir')} disabled={ampliando}>
                Volver
              </button>
              <button type="submit" className="btn-submit" disabled={ampliando}>
                {ampliando ? 'Ampliando...' : 'Ampliar y entrar'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
