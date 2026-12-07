import { categoriaDe } from '../features/catalogo/colecciones'
import type {
  ConsultaCatalogo,
  OrdenCatalogo,
  ProductoCatalogo,
  RespuestaCatalogo,
} from '../types/producto'

/** Base de la API educativa. Todos los servicios parten de aquí. */
export const API_BASE_URL = 'https://dummyjson.com'

/** Error de red con el código HTTP, para que la interfaz pueda distinguirlo. */
export class ErrorHttp extends Error {
  readonly estado: number

  constructor(estado: number, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorHttp'
    this.estado = estado
  }
}

type Parametros = Record<string, string | number>

/**
 * Cliente HTTP mínimo y compartido.
 * - Codifica los parámetros con URLSearchParams (espacios, tildes, &, etc.).
 * - Comprueba response.ok: fetch NO falla con 404 o 500, hay que revisarlo.
 * - Acepta un AbortSignal para poder cancelar la petición.
 * - Cabeceras opcionales (grupo 5: Authorization en GET /auth/me).
 */
export async function pedirJson<T>(
  ruta: string,
  parametros: Parametros = {},
  signal?: AbortSignal,
  cabeceras?: HeadersInit,
): Promise<T> {
  const url = new URL(ruta, API_BASE_URL)
  const busqueda = new URLSearchParams()
  for (const [clave, valor] of Object.entries(parametros)) {
    busqueda.set(clave, String(valor))
  }
  url.search = busqueda.toString()

  const respuesta = await fetch(url, { signal, headers: cabeceras })
  if (!respuesta.ok) {
    throw new ErrorHttp(
      respuesta.status,
      `El servidor respondió ${respuesta.status} al consultar ${ruta}.`,
    )
  }
  return (await respuesta.json()) as T
}

/**
 * POST genérico con cuerpo JSON. Comprueba response.ok igual que pedirJson.
 * DummyJSON responde como si guardara, pero los POST no persisten.
 */
export async function enviarJson<T>(ruta: string, cuerpo: unknown): Promise<T> {
  const respuesta = await fetch(new URL(ruta, API_BASE_URL), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  if (!respuesta.ok) {
    throw new ErrorHttp(
      respuesta.status,
      `El servidor respondió ${respuesta.status} al enviar ${ruta}.`,
    )
  }
  return (await respuesta.json()) as T
}

/** Campos usados por la tarjeta y el carrito; el detalle pide el resto al abrirse. */
const CAMPOS_CATALOGO = 'id,title,category,price,rating,stock,thumbnail'

const ORDEN_API: Record<OrdenCatalogo, Parametros> = {
  original: {},
  'precio-asc': { sortBy: 'price', order: 'asc' },
  'precio-desc': { sortBy: 'price', order: 'desc' },
  'nombre-asc': { sortBy: 'title', order: 'asc' },
}

/**
 * Servicio de productos. Elige el endpoint según la consulta:
 * - Con término:    GET /products/search?q=phone&limit=8&skip=0
 * - Con colección:  GET /products/category/smartphones?limit=8&skip=8
 * - Todo:           GET /products?limit=8&skip=8
 *
 * DummyJSON no sabe combinar búsqueda + categoría ni filtrar por precio. En
 * esos casos se pide la lista completa (limit=0) y se filtra y pagina aquí,
 * devolviendo la MISMA forma { products, total, skip, limit }. Así la vista y
 * el hook no cambian.
 */
export async function obtenerProductos(
  { termino, coleccion, orden, precioMaximo, pagina, porPagina }: ConsultaCatalogo,
  signal?: AbortSignal,
): Promise<RespuestaCatalogo> {
  const texto = termino.trim()
  const categoria = categoriaDe(coleccion)
  const skip = (pagina - 1) * porPagina
  const base: Parametros = { select: CAMPOS_CATALOGO, ...ORDEN_API[orden] }

  let ruta = '/products'
  if (texto) {
    ruta = '/products/search'
    base.q = texto
  } else if (categoria) {
    ruta = `/products/category/${encodeURIComponent(categoria)}`
  }

  const filtrarAqui = precioMaximo !== null || (texto !== '' && categoria !== null)

  if (!filtrarAqui) {
    // Paginación del servidor: solo viajan los productos de esta página.
    return pedirJson<RespuestaCatalogo>(ruta, { ...base, limit: porPagina, skip }, signal)
  }

  const todo = await pedirJson<RespuestaCatalogo>(ruta, { ...base, limit: 0 }, signal)
  const filtrados = todo.products.filter(
    (p: ProductoCatalogo) =>
      (!texto || !categoria || p.category === categoria) &&
      (precioMaximo === null || p.price <= precioMaximo),
  )
  return {
    products: filtrados.slice(skip, skip + porPagina),
    total: filtrados.length,
    skip,
    limit: porPagina,
  }
}
