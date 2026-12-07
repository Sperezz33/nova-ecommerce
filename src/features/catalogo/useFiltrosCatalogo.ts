import { useEffect, useState } from 'react'
import type { ColeccionId, OrdenCatalogo } from '../../types/producto'
import {
  FILTROS_INICIALES,
  guardarUltimaBusqueda,
  leerUltimaBusqueda,
  type FiltrosCatalogo,
} from './ultimaBusqueda'

/** Espera tras la última tecla antes de pedir a la API. */
const ESPERA_MS = 350

/** Convierte lo escrito en el campo de precio en un límite (0 o vacío = sin límite). */
function aPrecio(texto: string): number | null {
  const valor = Number(texto.replace(',', '.'))
  return texto.trim() === '' || !Number.isFinite(valor) || valor <= 0 ? null : valor
}

/**
 * Estado de los filtros del catálogo.
 *
 * Separa lo ESCRITO (`texto`, `textoPrecio`: cambian en cada tecla) de lo
 * SOLICITADO (`filtros`: lo que de verdad se pide a la API). Lo escrito pasa a
 * solicitado tras una breve espera, para no lanzar una petición por tecla.
 */
export function useFiltrosCatalogo() {
  const [filtros, setFiltros] = useState<FiltrosCatalogo>(leerUltimaBusqueda)
  const [texto, setTexto] = useState(filtros.termino)
  const [textoPrecio, setTextoPrecio] = useState(
    filtros.precioMaximo === null ? '' : String(filtros.precioMaximo),
  )

  // Lo escrito en el buscador → término solicitado (con espera).
  useEffect(() => {
    const termino = texto.trim()
    if (termino === filtros.termino) return
    const id = setTimeout(() => setFiltros((f) => ({ ...f, termino, pagina: 1 })), ESPERA_MS)
    return () => clearTimeout(id)
  }, [texto, filtros.termino])

  // Lo escrito en "Precio máximo" → límite solicitado (con espera).
  useEffect(() => {
    const precioMaximo = aPrecio(textoPrecio)
    if (precioMaximo === filtros.precioMaximo) return
    const id = setTimeout(() => setFiltros((f) => ({ ...f, precioMaximo, pagina: 1 })), ESPERA_MS)
    return () => clearTimeout(id)
  }, [textoPrecio, filtros.precioMaximo])

  useEffect(() => {
    guardarUltimaBusqueda(filtros)
  }, [filtros])

  return {
    filtros,
    texto,
    textoPrecio,
    setTexto,
    setTextoPrecio,
    /** Enter en el buscador: pedir ya, sin esperar. */
    buscarAhora: () => setFiltros((f) => ({ ...f, termino: texto.trim(), pagina: 1 })),
    /** Buscador de la cabecera: busca en toda la tienda. */
    buscarEnTienda: (termino: string) => {
      setTexto(termino)
      setFiltros((f) => ({ ...f, termino: termino.trim(), coleccion: 'todo', pagina: 1 }))
    },
    /** Buscador de la cabecera, mientras se escribe: busca en toda la tienda. */
    escribirEnTienda: (termino: string) => {
      setTexto(termino)
      // Si ya está en "todo", devuelve el mismo objeto y React no vuelve a dibujar.
      setFiltros((f) => (f.coleccion === 'todo' ? f : { ...f, coleccion: 'todo', pagina: 1 }))
    },
    cambiarColeccion: (coleccion: ColeccionId) =>
      setFiltros((f) => ({ ...f, coleccion, pagina: 1 })),
    /** Banners de portada: colección y, opcionalmente, un término. */
    mostrarColeccion: (coleccion: ColeccionId, termino = '') => {
      setTexto(termino)
      setFiltros((f) => ({ ...f, termino, coleccion, pagina: 1 }))
    },
    cambiarOrden: (orden: OrdenCatalogo) => setFiltros((f) => ({ ...f, orden, pagina: 1 })),
    irAPagina: (pagina: number) => setFiltros((f) => ({ ...f, pagina })),
    restablecer: () => {
      setTexto('')
      setTextoPrecio('')
      setFiltros(FILTROS_INICIALES)
    },
  }
}

export type ControlFiltros = ReturnType<typeof useFiltrosCatalogo>
