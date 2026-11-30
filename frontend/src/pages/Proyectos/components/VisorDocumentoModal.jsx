import { useEffect, useRef, useState } from 'react'
import { actorHeaders } from '../../../utils/actor'
import './ModalNuevoProyecto.css'
import './VisorDocumentoModal.css'

// Rutas relativas: pasan por el proxy de Vite (dev y preview), sin CORS.
const API_BASE_URL = ''

function extensionDe(nombre) {
  const punto = (nombre || '').lastIndexOf('.')
  return punto >= 0 ? nombre.slice(punto + 1).toLowerCase() : ''
}

function VisorHojasExcel({ hojas }) {
  const [activa, setActiva] = useState(0)

  if (!hojas.length) {
    return <p className="visor-documento__estado">El archivo no tiene hojas con datos.</p>
  }

  return (
    <div className="visor-documento__excel">
      {hojas.length > 1 && (
        <div className="visor-documento__tabs">
          {hojas.map((hoja, indice) => (
            <button
              key={hoja.nombre}
              type="button"
              className={
                indice === activa
                  ? 'visor-documento__tab visor-documento__tab--activa'
                  : 'visor-documento__tab'
              }
              onClick={() => setActiva(indice)}
            >
              {hoja.nombre}
            </button>
          ))}
        </div>
      )}
      <div className="visor-documento__tabla-wrap" dangerouslySetInnerHTML={{ __html: hojas[activa].html }} />
    </div>
  )
}

export default function VisorDocumentoModal({ proyectoId, documento, onCerrar, footerExtra }) {
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [contenido, setContenido] = useState(null)
  const urlObjetoRef = useRef(null)

  useEffect(() => {
    if (!documento) return
    let cancelado = false
    // La carga y conversión del documento es asíncrona; estos estados
    // iniciales reflejan el arranque de esa carga para este documento.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCargando(true)
    setError('')
    setContenido(null)

    const liberarUrlObjeto = () => {
      if (urlObjetoRef.current) {
        URL.revokeObjectURL(urlObjetoRef.current)
        urlObjetoRef.current = null
      }
    }

    const cargar = async () => {
      try {
        const respuesta = await fetch(
          `${API_BASE_URL}/proyectos/${proyectoId}/documentos/${documento.id}/descargar`,
          { headers: { ...actorHeaders() } },
        )
        if (!respuesta.ok) {
          const detalle = await respuesta.json().catch(() => null)
          throw new Error(detalle?.detail || 'No se pudo cargar el documento')
        }
        const blob = await respuesta.blob()
        if (cancelado) return

        const extension = extensionDe(documento.nombre)

        if (extension === 'pdf') {
          liberarUrlObjeto()
          const url = URL.createObjectURL(blob)
          urlObjetoRef.current = url
          setContenido({ tipo: 'pdf', url })
        } else if (extension === 'txt' || extension === 'md') {
          const texto = await blob.text()
          if (cancelado) return
          setContenido({ tipo: 'texto', texto })
        } else if (extension === 'docx') {
          const [mammothModulo, arrayBuffer] = await Promise.all([import('mammoth'), blob.arrayBuffer()])
          const mammoth = mammothModulo.convertToHtml ? mammothModulo : mammothModulo.default
          const resultado = await mammoth.convertToHtml({ arrayBuffer })
          if (cancelado) return
          setContenido({ tipo: 'html', html: resultado.value })
        } else if (extension === 'xlsx') {
          const [XLSX, arrayBuffer] = await Promise.all([import('xlsx'), blob.arrayBuffer()])
          const libro = XLSX.read(arrayBuffer, { type: 'array' })
          const hojas = libro.SheetNames.map((nombreHoja) => ({
            nombre: nombreHoja,
            html: XLSX.utils.sheet_to_html(libro.Sheets[nombreHoja]),
          }))
          if (cancelado) return
          setContenido({ tipo: 'hojas', hojas })
        } else if (extension === 'pptx') {
          const [{ default: JSZip }, arrayBuffer] = await Promise.all([import('jszip'), blob.arrayBuffer()])
          const zip = await JSZip.loadAsync(arrayBuffer)
          const numeroDeRuta = (ruta) => parseInt(ruta.match(/slide(\d+)\.xml$/)[1], 10)
          const rutasDiapositivas = Object.keys(zip.files)
            .filter((ruta) => /^ppt\/slides\/slide\d+\.xml$/.test(ruta))
            .sort((a, b) => numeroDeRuta(a) - numeroDeRuta(b))

          const parser = new DOMParser()
          const diapositivas = []
          for (const ruta of rutasDiapositivas) {
            const xml = await zip.files[ruta].async('text')
            const xmlDoc = parser.parseFromString(xml, 'application/xml')
            const textos = Array.from(xmlDoc.getElementsByTagName('a:t'))
              .map((nodo) => nodo.textContent)
              .filter(Boolean)
            diapositivas.push(textos.join(' '))
          }
          if (cancelado) return
          setContenido({ tipo: 'pptx', diapositivas })
        } else {
          setContenido({ tipo: 'no-soportado' })
        }
      } catch (err) {
        if (!cancelado) setError(err.message)
      } finally {
        if (!cancelado) setCargando(false)
      }
    }

    cargar()

    return () => {
      cancelado = true
      liberarUrlObjeto()
    }
  }, [proyectoId, documento])

  if (!documento) return null

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-contenido visor-documento__contenido" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{documento.nombre}</h2>
          <button className="modal-close" onClick={onCerrar}>&times;</button>
        </div>

        <div className="visor-documento__cuerpo">
          {cargando && <p className="visor-documento__estado">Cargando vista previa...</p>}
          {!cargando && error && <div className="modal-error">{error}</div>}

          {!cargando && !error && contenido?.tipo === 'pdf' && (
            <iframe title={documento.nombre} src={contenido.url} className="visor-documento__pdf" />
          )}

          {!cargando && !error && contenido?.tipo === 'texto' && (
            <pre className="visor-documento__texto">{contenido.texto}</pre>
          )}

          {!cargando && !error && contenido?.tipo === 'html' && (
            <div className="visor-documento__html" dangerouslySetInnerHTML={{ __html: contenido.html }} />
          )}

          {!cargando && !error && contenido?.tipo === 'hojas' && <VisorHojasExcel hojas={contenido.hojas} />}

          {!cargando && !error && contenido?.tipo === 'pptx' && (
            <>
              <p className="visor-documento__aviso">
                Vista previa de solo texto: PowerPoint no se puede renderizar con su diseño original en el navegador.
              </p>
              <ol className="visor-documento__diapositivas">
                {contenido.diapositivas.map((texto, indice) => (
                  <li key={indice}>
                    <strong>Diapositiva {indice + 1}</strong>
                    <p>{texto || '(sin texto)'}</p>
                  </li>
                ))}
              </ol>
            </>
          )}

          {!cargando && !error && contenido?.tipo === 'no-soportado' && (
            <p className="visor-documento__estado">No hay una vista previa disponible para este tipo de archivo.</p>
          )}
        </div>

        <div className="modal-footer">
          {footerExtra}
          <button type="button" className="btn-cancel" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
