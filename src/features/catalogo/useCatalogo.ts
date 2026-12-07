import { useCallback, useEffect, useState } from 'react'
import { obtenerProductos } from '../../services/api'
import type { ConsultaCatalogo, ProductoCatalogo, RespuestaCatalogo } from '../../types/producto'

export type EstadoPeticion = 'cargando' | 'exito' | 'error'

export interface ResultadoCatalogo {
  productos: ProductoCatalogo[]
  total: number
  totalPaginas: number
  estado: EstadoPeticion
  error: string | null
  reintentar: () => void
}

/** Lo que devolvió la última petición terminada, marcado con la consulta que la originó. */
type Respuesta =
  | { clave: string; datos: RespuestaCatalogo }
  | { clave: string; error: string }

/**
 * Traduce el error a un mensaje en español. Sin conexión, fetch lanza un
 * TypeError con un texto del navegador en inglés ("Failed to fetch").
 */
function mensajeDeError(causa: unknown): string {
  if (causa instanceof TypeError) return 'No pudimos conectar con el servidor. Revisa tu conexión.'
  if (causa instanceof Error) return causa.message
  return 'Error desconocido.'
}

/**
 * Hook del catálogo: la vista le dice QUÉ quiere (término, colección, orden,
 * precio, página) y el hook se encarga de CÓMO conseguirlo (petición, estados
 * y cancelación).
 *
 * Cada vez que cambia la consulta o se pide reintentar, el efecto:
 *   1. crea un AbortController,
 *   2. lanza la petición con su signal,
 *   3. en la limpieza aborta la petición anterior.
 * Así una respuesta vieja (lenta) nunca pisa a la más reciente.
 *
 * "cargando" no se guarda: se deduce. Si la última respuesta no corresponde a
 * la consulta actual, todavía estamos esperando la nueva.
 */
export function useCatalogo(consulta: ConsultaCatalogo): ResultadoCatalogo {
  const { termino, coleccion, orden, precioMaximo, pagina, porPagina } = consulta
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  // Cambiar este número vuelve a disparar el efecto sin cambiar la consulta.
  const [intento, setIntento] = useState(0)

  const clave = JSON.stringify([termino, coleccion, orden, precioMaximo, pagina, porPagina, intento])

  useEffect(() => {
    const controlador = new AbortController()

    obtenerProductos(
      { termino, coleccion, orden, precioMaximo, pagina, porPagina },
      controlador.signal,
    )
      .then((datos) => {
        if (controlador.signal.aborted) return
        setRespuesta({ clave, datos })
      })
      .catch((causa: unknown) => {
        // Una petición cancelada no es un error: la reemplazó otra más nueva.
        if (controlador.signal.aborted) return
        setRespuesta({
          clave,
          error: mensajeDeError(causa),
        })
      })

    return () => controlador.abort()
  }, [clave, termino, coleccion, orden, precioMaximo, pagina, porPagina])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  const vigente = respuesta?.clave === clave ? respuesta : null
  const estado: EstadoPeticion = !vigente ? 'cargando' : 'error' in vigente ? 'error' : 'exito'
  const datos = vigente && 'datos' in vigente ? vigente.datos : null
  const total = datos?.total ?? 0

  return {
    productos: datos?.products ?? [],
    total,
    totalPaginas: Math.max(1, Math.ceil(total / porPagina)),
    estado,
    error: vigente && 'error' in vigente ? vigente.error : null,
    reintentar,
  }
}
