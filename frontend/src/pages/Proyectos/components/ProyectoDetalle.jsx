import { useEffect, useMemo, useRef, useState } from 'react'
import { getInitials, getAvatarColors } from '../../../utils/avatarUtils'
import { actorHeaders } from '../../../utils/actor'
import ProyectoAccionesMenu from './ProyectoAccionesMenu'
import DocumentoPendienteModal from './DocumentoPendienteModal'
import DocumentosPorAprobarModal from './DocumentosPorAprobarModal'
import SubirDocumentoInfoModal from './SubirDocumentoInfoModal'
import ConfirmarEliminarModal from './ConfirmarEliminarModal'
import DocumentoEliminadoModal from './DocumentoEliminadoModal'
import EstadoRag from './EstadoRag'
import HistorialVersiones from './HistorialVersiones'
import ModalNuevaVersion from './ModalNuevaVersion'
import DocumentoAccionesMenu from './DocumentoAccionesMenu'
import VisorDocumentoModal from './VisorDocumentoModal'
import './ProyectoDetalle.css'

const API_BASE_URL = 'http://127.0.0.1:8000'
const EXTENSIONES_PERMITIDAS = ['.docx', '.pdf', '.xlsx', '.pptx', '.txt', '.md']
const TAMANO_MAXIMO_BYTES = 30 * 1024 * 1024 // 30MB

const IconVolver = (p) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" {...p}>
    <polyline points="15 18 9 12 15 6" />
  </svg>
)

const IconCalendarioMini = (p) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
)

const IconUsuariosMini = (p) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <circle cx="9" cy="8" r="3" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.5a3 3 0 0 1 0 6" />
    <path d="M17.5 14.2a6.5 6.5 0 0 1 4 5.8" />
  </svg>
)

const IconDocMini = (p) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <path d="M6 3h9l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
    <path d="M14 3v5h5" />
  </svg>
)

const IconBuscarMini = (p) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-3.5-3.5" />
  </svg>
)

const IconChat = (p) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
)

const IconSubir = (p) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <path d="M12 3v12" />
    <polyline points="7 8 12 3 17 8" />
    <path d="M5 21h14" />
  </svg>
)

const IconRelojMini = (p) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  </svg>
)

const IconHistorial = (p) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5M12 7v5l3 2" />
  </svg>
)

function formatFecha(fechaStr) {
  if (!fechaStr) return ''
  // Las fechas "solo día" (YYYY-MM-DD, ej. fecha_fin) se parsean en UTC
  // para que el huso horario local no recorra el día al mostrarlo.
  const esSoloFecha = /^\d{4}-\d{2}-\d{2}$/.test(fechaStr)
  if (esSoloFecha) {
    const [anio, mes, dia] = fechaStr.split('-').map(Number)
    const fecha = new Date(Date.UTC(anio, mes - 1, dia))
    return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(fecha)
  }
  const fecha = new Date(fechaStr)
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(fecha)
}

export default function ProyectoDetalle({
  proyecto,
  sesion,
  onVolver,
  onIniciarChat,
  onArchivar,
  onEliminar,
  onActividad,
  estadoRag,
  cargaDocumentos,
}) {
  const [tab, setTab] = useState('documentos')
  const [busqueda, setBusqueda] = useState('')

  const [documentos, setDocumentos] = useState([])
  const [cargandoDocumentos, setCargandoDocumentos] = useState(true)
  const [errorDocumentos, setErrorDocumentos] = useState(null)
  const [mostrarInfoSubida, setMostrarInfoSubida] = useState(false)
  const [documentoPendienteAviso, setDocumentoPendienteAviso] = useState(null)
  const [mostrarAprobacion, setMostrarAprobacion] = useState(false)
  const [pendientesCount, setPendientesCount] = useState(0)
  const [documentoAEliminar, setDocumentoAEliminar] = useState(null)
  const [eliminandoDocumento, setEliminandoDocumento] = useState(false)
  const [documentoEliminadoAviso, setDocumentoEliminadoAviso] = useState(false)
  const [documentoVersion, setDocumentoVersion] = useState(null)
  const [documentoHistorial, setDocumentoHistorial] = useState(null)
  const [documentoAVer, setDocumentoAVer] = useState(null)
  const [versiones, setVersiones] = useState([])
  const [cargandoVersiones, setCargandoVersiones] = useState(false)
  const [errorVersiones, setErrorVersiones] = useState(null)
  const inputArchivoRef = useRef(null)
  const ragListo = estadoRag?.estado === 'listo'
  const subiendo = cargaDocumentos?.activa

  const estado = proyecto.archivado ? 'archivado' : (proyecto.estado || '').toLowerCase()
  const miembros = proyecto.miembros || []
  const puedeEliminarDocumentos = sesion?.rol === 'Administrador' || sesion?.rol === 'Jefe de Proyecto'
  const esResponsableDeEsteProyecto = (proyecto.responsables || []).some((r) => r.id === sesion?.id)
  const puedeAprobarDocumentos =
    sesion?.rol === 'Administrador' || (sesion?.rol === 'Jefe de Proyecto' && esResponsableDeEsteProyecto)

  const fetchPendientesCount = async () => {
    if (!puedeAprobarDocumentos) return
    try {
      const respuesta = await fetch(`${API_BASE_URL}/proyectos/${proyecto.id}/documentos/pendientes`, {
        headers: { ...actorHeaders() },
      })
      if (!respuesta.ok) return
      const data = await respuesta.json()
      setPendientesCount(data.length)
    } catch {
      // El contador es informativo; si falla, simplemente no se actualiza.
    }
  }

  const fetchDocumentos = async () => {
    setCargandoDocumentos(true)
    setErrorDocumentos(null)
    try {
      const response = await fetch(`${API_BASE_URL}/proyectos/${proyecto.id}/documentos`, {
        headers: { ...actorHeaders() },
      })
      if (!response.ok) {
        const detalle = await response.json().catch(() => null)
        throw new Error(detalle?.detail || 'No se pudieron cargar los documentos del proyecto')
      }
      const data = await response.json()
      setDocumentos(data)
    } catch (err) {
      setErrorDocumentos(err.message)
      setDocumentos([])
    } finally {
      setCargandoDocumentos(false)
    }
  }

  useEffect(() => {
    // La consulta asincrona sincroniza la tabla con el proyecto seleccionado.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDocumentos()
    fetchPendientesCount()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proyecto.id])

  const documentosFiltrados = useMemo(() => {
    return documentos.filter((doc) => doc.nombre.toLowerCase().includes(busqueda.toLowerCase()))
  }, [documentos, busqueda])

  const handleSubirClick = () => setMostrarInfoSubida(true)

  const handleContinuarSubida = () => {
    setMostrarInfoSubida(false)
    inputArchivoRef.current?.click()
  }

  const handleArchivoSeleccionado = async (e) => {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return

    const extension = `.${archivo.name.split('.').pop()?.toLowerCase() || ''}`
    if (!EXTENSIONES_PERMITIDAS.includes(extension)) {
      setErrorDocumentos(
        'Solo se admiten documentos Word (.docx), PDF, Excel (.xlsx), PowerPoint (.pptx), Bloc de notas (.txt) o Markdown (.md).',
      )
      return
    }
    if (archivo.size > TAMANO_MAXIMO_BYTES) {
      setErrorDocumentos('El archivo supera el límite de 30MB permitido.')
      return
    }

    setErrorDocumentos(null)
    try {
      const documentoSubido = await cargaDocumentos.subirDocumento({ proyectoId: proyecto.id, archivo })
      await fetchDocumentos()
      if (documentoSubido.estado_aprobacion === 'PENDIENTE') {
        setDocumentoPendienteAviso(documentoSubido.nombre)
      }
      onActividad?.()
    } catch (err) {
      if (err.message !== 'Carga cancelada') setErrorDocumentos(err.message)
    }
  }

  const handleSubirVersion = async (archivo) => {
    if (!documentoVersion) return
    const extension = `.${archivo.name.split('.').pop()?.toLowerCase() || ''}`
    if (!EXTENSIONES_PERMITIDAS.includes(extension)) {
      setErrorDocumentos(
        'Solo se admiten documentos Word (.docx), PDF, Excel (.xlsx), PowerPoint (.pptx), Bloc de notas (.txt) o Markdown (.md).',
      )
      return
    }
    if (archivo.size > TAMANO_MAXIMO_BYTES) {
      setErrorDocumentos('El archivo supera el límite de 30MB permitido.')
      return
    }
    setErrorDocumentos(null)
    try {
      await cargaDocumentos.subirVersion({
        proyectoId: proyecto.id,
        documento: documentoVersion,
        archivo,
      })
      setDocumentoVersion(null)
      await fetchDocumentos()
      onActividad?.()
    } catch (err) {
      if (err.message === 'Carga cancelada') setDocumentoVersion(null)
      else setErrorDocumentos(err.message)
    }
  }

  const abrirHistorial = async (documento) => {
    setDocumentoHistorial(documento)
    setVersiones([])
    setErrorVersiones(null)
    setCargandoVersiones(true)
    try {
      const response = await fetch(`${API_BASE_URL}/proyectos/${proyecto.id}/documentos/${documento.id}/versiones`, {
        headers: { ...actorHeaders() },
      })
      if (!response.ok) {
        const detalle = await response.json().catch(() => null)
        throw new Error(detalle?.detail || 'No se pudo cargar el historial de versiones')
      }
      setVersiones(await response.json())
    } catch (err) {
      setErrorVersiones(err.message)
    } finally {
      setCargandoVersiones(false)
    }
  }

  const handleDescargarDocumento = async (documento) => {
    try {
      const response = await fetch(`${API_BASE_URL}/proyectos/${proyecto.id}/documentos/${documento.id}/descargar`, {
        headers: { ...actorHeaders() },
      })
      if (!response.ok) {
        const detalle = await response.json().catch(() => null)
        throw new Error(detalle?.detail || 'No se pudo descargar el documento')
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = documento.nombre
      document.body.appendChild(enlace)
      enlace.click()
      enlace.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setErrorDocumentos(err.message)
    }
  }

  const handlePedirEliminarDocumento = (documento) => {
    if (!puedeEliminarDocumentos) return
    setDocumentoAEliminar(documento)
  }

  const handleConfirmarEliminarDocumento = async () => {
    if (!documentoAEliminar) return
    const exito = await handleEliminarDocumento(documentoAEliminar.id)
    setDocumentoAEliminar(null)
    if (exito) setDocumentoEliminadoAviso(true)
  }

  const handleEliminarDocumento = async (idDocumento) => {
    if (!puedeEliminarDocumentos) return false
    setEliminandoDocumento(true)
    try {
      const response = await fetch(`${API_BASE_URL}/proyectos/${proyecto.id}/documentos/${idDocumento}`, {
        method: 'DELETE',
        headers: { ...actorHeaders() },
      })
      if (!response.ok) {
        const detalle = await response.json().catch(() => null)
        throw new Error(detalle?.detail || 'No se pudo eliminar el documento')
      }
      setDocumentos((prev) => prev.filter((doc) => doc.id !== idDocumento))
      return true
    } catch (err) {
      setErrorDocumentos(err.message)
      return false
    } finally {
      setEliminandoDocumento(false)
    }
  }

  return (
    <div className="proyecto-detalle">
      <div className="proyecto-detalle__breadcrumb">
        <button type="button" className="proyecto-detalle__volver" onClick={onVolver}>
          <IconVolver />
          VOLVER A PROYECTOS
        </button>
        <span className="proyecto-detalle__separador">/</span>
        <span className="proyecto-detalle__crumb">Proyectos</span>
        <span className="proyecto-detalle__separador">/</span>
        <span className="proyecto-detalle__crumb proyecto-detalle__crumb--activo">{proyecto.nombre}</span>
      </div>

      <div className="proyecto-detalle__header">
        <div className="proyecto-detalle__header-top">
          <div className="proyecto-detalle__header-info">
            <div className="proyecto-detalle__titulo-fila">
              <h1 className="proyecto-detalle__titulo">{proyecto.nombre}</h1>
              <span className="proyecto-detalle__codigo">{proyecto.codigo || '#PRJ-000'}</span>
              <span className={`proyecto-detalle__badge proyecto-detalle__badge--${estado}`}>
                <span className="proyecto-detalle__badge-dot" />
                {proyecto.archivado ? 'FINALIZADO' : proyecto.estado?.toUpperCase()}
              </span>
            </div>

            {proyecto.descripcion && (
              <p className="proyecto-detalle__descripcion">{proyecto.descripcion}</p>
            )}

            <div className="proyecto-detalle__meta">
              {(proyecto.responsables || []).map((responsable) => (
                <span key={responsable.id} className="proyecto-detalle__meta-item">
                  <span className="proyecto-detalle__meta-avatar">{getInitials(responsable.nombre)}</span>
                  <strong>{responsable.nombre}</strong>
                  <span className="proyecto-detalle__meta-tenue">({responsable.rol || 'Jefe de Proyectos'})</span>
                </span>
              ))}
              <span className="proyecto-detalle__meta-sep">•</span>
              <span className="proyecto-detalle__meta-item">
                <IconCalendarioMini />
                Creado: <strong>{formatFecha(proyecto.fecha_creacion)}</strong>
              </span>
              {proyecto.fecha_fin && (
                <>
                  <span className="proyecto-detalle__meta-sep">•</span>
                  <span className="proyecto-detalle__meta-item">
                    <IconCalendarioMini />
                    Fecha límite: <strong>{formatFecha(proyecto.fecha_fin)}</strong>
                  </span>
                </>
              )}
              <span className="proyecto-detalle__meta-sep">•</span>
              <span className="proyecto-detalle__meta-item">
                <IconUsuariosMini />
                <strong>{miembros.length}</strong> miembros
              </span>
              <span className="proyecto-detalle__meta-sep">•</span>
              <span className="proyecto-detalle__meta-item">
                <IconDocMini />
                <strong>{documentos.length}</strong> expedientes
              </span>
            </div>
          </div>

          <ProyectoAccionesMenu proyecto={proyecto} onArchivar={onArchivar} onEliminar={onEliminar} />
        </div>
      </div>

      <EstadoRag estado={estadoRag?.estado} mensaje={estadoRag?.mensaje} onReintentar={estadoRag?.refrescar} />

      <div className="proyecto-detalle__acciones">
        <button
          type="button"
          className="proyecto-detalle__accion proyecto-detalle__accion--principal"
          onClick={() => onIniciarChat?.()}
          disabled={!ragListo}
          title={!ragListo ? 'El asistente documental todavía se está preparando' : undefined}
        >
          <span className="proyecto-detalle__accion-info">
            <span className="proyecto-detalle__accion-icono proyecto-detalle__accion-icono--principal">
              <IconChat />
            </span>
            <span className="proyecto-detalle__accion-titulo">{ragListo ? 'Iniciar Chat con IA' : 'Preparando Chat con IA'}</span>
          </span>
          <span className="proyecto-detalle__accion-btn proyecto-detalle__accion-btn--oscuro">Consultar</span>
        </button>

        <button type="button" className="proyecto-detalle__accion" onClick={handleSubirClick} disabled={subiendo || !ragListo}>
          <span className="proyecto-detalle__accion-info">
            <span className="proyecto-detalle__accion-icono">
              <IconSubir />
            </span>
            <span className="proyecto-detalle__accion-titulo">Subir Documentos</span>
          </span>
          <span className="proyecto-detalle__accion-btn">{!ragListo ? 'Preparando...' : subiendo ? 'Subiendo...' : 'Seleccionar'}</span>
        </button>
        <input
          ref={inputArchivoRef}
          type="file"
          accept=".docx,.pdf,.xlsx,.pptx,.txt,.md"
          style={{ display: 'none' }}
          onChange={handleArchivoSeleccionado}
        />

        {puedeAprobarDocumentos && (
          <button
            type="button"
            className="proyecto-detalle__accion"
            onClick={() => setMostrarAprobacion(true)}
          >
            <span className="proyecto-detalle__accion-info">
              <span className="proyecto-detalle__accion-icono">
                <IconRelojMini />
              </span>
              <span className="proyecto-detalle__accion-titulo">Documentos por Aprobar</span>
            </span>
            <span className="proyecto-detalle__accion-btn">
              {pendientesCount > 0 ? `${pendientesCount} pendiente${pendientesCount === 1 ? '' : 's'}` : 'Ver'}
            </span>
          </button>
        )}
      </div>

      <nav className="proyecto-detalle__tabs">
        <button
          type="button"
          className={`proyecto-detalle__tab ${tab === 'documentos' ? 'proyecto-detalle__tab--activo' : ''}`}
          onClick={() => setTab('documentos')}
        >
          <IconDocMini />
          Documentos
          <span className="proyecto-detalle__tab-contador proyecto-detalle__tab-contador--activo">
            {documentos.length}
          </span>
        </button>
        <button
          type="button"
          className={`proyecto-detalle__tab ${tab === 'miembros' ? 'proyecto-detalle__tab--activo' : ''}`}
          onClick={() => setTab('miembros')}
        >
          <IconUsuariosMini />
          Miembros
          <span className="proyecto-detalle__tab-contador">{miembros.length}</span>
        </button>
      </nav>

      {tab === 'documentos' ? (
        <div className="proyecto-detalle__contenido">
          <div className="proyecto-detalle__toolbar">
            <div className="proyecto-detalle__buscador">
              <IconBuscarMini className="proyecto-detalle__buscador-icono" />
              <input
                type="text"
                placeholder="Buscar por nombre de documento..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
          </div>

          <div className="proyecto-detalle__tabla-wrap">
            <div className="proyecto-detalle__tabla-header">
              <div className="proyecto-detalle__col-nombre">NOMBRE DE EXPEDIENTE</div>
              <div>FRAGMENTOS INDEXADOS</div>
              <div>ESTADO</div>
              <div>FECHA DE SUBIDA</div>
              <div className="proyecto-detalle__col-comandos">OPCIONES</div>
            </div>

            {cargandoDocumentos ? (
              <div className="proyecto-detalle__vacio">Cargando documentos...</div>
            ) : errorDocumentos ? (
              <div className="proyecto-detalle__vacio">Error: {errorDocumentos}</div>
            ) : documentosFiltrados.length === 0 ? (
              <div className="proyecto-detalle__vacio">No se encontraron expedientes con los filtros seleccionados.</div>
            ) : (
              documentosFiltrados.map((doc) => (
                <div key={doc.id} className="proyecto-detalle__fila">
                  <div className="proyecto-detalle__col-nombre">
                    <span className="proyecto-detalle__icono-archivo" style={{ background: 'rgba(165,240,234,0.5)', color: '#156965' }}>
                      <IconDocMini />
                    </span>
                    <div className="proyecto-detalle__archivo-info">
                      <span className="proyecto-detalle__archivo-nombre">{doc.nombre}</span>
                      <span className="proyecto-detalle__archivo-version">Versión vigente: v{doc.numero_version || '1'}</span>
                    </div>
                  </div>

                  <div className="proyecto-detalle__col-dimensiones">
                    <span>{doc.chunks_indexados}</span>
                  </div>

                  <div>
                    {doc.estado_aprobacion === 'PENDIENTE' ? (
                      <span className="proyecto-detalle__estado-ocr proyecto-detalle__estado-ocr--pendiente">
                        <span className="proyecto-detalle__estado-ocr-dot" />
                        PENDIENTE
                      </span>
                    ) : (
                      <span className="proyecto-detalle__estado-ocr">
                        <span className="proyecto-detalle__estado-ocr-dot" />
                        INDEXADO
                      </span>
                    )}
                  </div>

                  <div className="proyecto-detalle__col-autor">
                    <span className="proyecto-detalle__tenue">{formatFecha(doc.fecha_subida)}</span>
                  </div>

                  <div className="proyecto-detalle__col-comandos">
                    <button
                      type="button"
                      className="proyecto-detalle__btn-version"
                      onClick={() => abrirHistorial(doc)}
                      title="Ver historial de versiones"
                    >
                      <IconHistorial /> Historial
                    </button>
                    {puedeEliminarDocumentos && (
                      <button
                        type="button"
                        className="proyecto-detalle__btn-version proyecto-detalle__btn-version--principal"
                        onClick={() => setDocumentoVersion(doc)}
                        disabled={!ragListo || subiendo}
                        title={!ragListo ? 'El modelo documental todavía se está preparando' : 'Subir nueva versión'}
                      >
                        <IconSubir /> Nueva versión
                      </button>
                    )}
                    <DocumentoAccionesMenu
                      documento={doc}
                      onVer={setDocumentoAVer}
                      onDescargar={handleDescargarDocumento}
                      onEliminar={puedeEliminarDocumentos ? handlePedirEliminarDocumento : null}
                    />
                  </div>
                </div>
              ))
            )}

            <div className="proyecto-detalle__tabla-footer">
              <div className="proyecto-detalle__footer-info">
                <span>Mostrando {documentosFiltrados.length} de {documentos.length} documentos</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="proyecto-detalle__miembros">
          {miembros.length === 0 ? (
            <div className="proyecto-detalle__vacio">Este proyecto todavía no tiene miembros asignados.</div>
          ) : (
            miembros.map((miembro) => {
              const { background, color } = getAvatarColors(miembro.nombre)
              return (
                <div key={miembro.id} className="proyecto-detalle__miembro">
                  <span className="proyecto-detalle__miembro-avatar" style={{ backgroundColor: background, color }}>
                    {getInitials(miembro.nombre)}
                  </span>
                  <div>
                    <strong>{miembro.nombre}</strong>
                    <span>{miembro.rol}</span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      <SubirDocumentoInfoModal
        visible={mostrarInfoSubida}
        onCerrar={() => setMostrarInfoSubida(false)}
        onContinuar={handleContinuarSubida}
      />

      <DocumentoPendienteModal
        nombreDocumento={documentoPendienteAviso}
        onCerrar={() => setDocumentoPendienteAviso(null)}
      />

      <ConfirmarEliminarModal
        nombreDocumento={documentoAEliminar?.nombre}
        eliminando={eliminandoDocumento}
        onCancelar={() => setDocumentoAEliminar(null)}
        onConfirmar={handleConfirmarEliminarDocumento}
      />

      <DocumentoEliminadoModal
        visible={documentoEliminadoAviso}
        onCerrar={() => setDocumentoEliminadoAviso(false)}
      />

      {mostrarAprobacion && (
        <DocumentosPorAprobarModal
          proyectoId={proyecto.id}
          onCerrar={() => setMostrarAprobacion(false)}
          onCambio={() => {
            fetchDocumentos()
            fetchPendientesCount()
          }}
        />
      )}

      <ModalNuevaVersion
        key={documentoVersion?.id || 'cerrado'}
        documento={documentoVersion}
        cargando={subiendo}
        onCancelar={() => setDocumentoVersion(null)}
        onConfirmar={handleSubirVersion}
      />
      <HistorialVersiones
        documento={documentoHistorial}
        versiones={versiones}
        cargando={cargandoVersiones}
        error={errorVersiones}
        onCerrar={() => setDocumentoHistorial(null)}
      />
      <VisorDocumentoModal
        proyectoId={proyecto.id}
        documento={documentoAVer}
        onCerrar={() => setDocumentoAVer(null)}
      />
    </div>
  )
}
