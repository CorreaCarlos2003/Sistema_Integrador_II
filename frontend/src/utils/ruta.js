// Navegación basada en el hash de la URL: #seccion/param1/param2...
// Permite que al recargar la página se conserve la pantalla en la que estaba
// el usuario (por ejemplo #proyectos/13/chat), sin depender de un router.

export function leerRuta() {
  return window.location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent)
}

export function escribirRuta(segmentos, { reemplazar = false } = {}) {
  const ruta = segmentos.filter((s) => s !== null && s !== undefined && s !== '').map(encodeURIComponent).join('/')
  const hash = ruta ? `#${ruta}` : ''
  if (window.location.hash === hash) return
  const url = `${window.location.pathname}${window.location.search}${hash}`
  if (reemplazar) window.history.replaceState(null, '', url)
  else window.history.pushState(null, '', url)
}
