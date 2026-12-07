/**
 * Contratos compartidos del catálogo (definidos por el grupo 1).
 *
 * Reflejan la forma de los datos que devuelve DummyJSON. Los demás grupos
 * (carrito, checkout, detalle, favoritos…) deben reutilizar estos tipos en
 * lugar de declarar los suyos, para que todos hablen del mismo "Producto".
 */

/** Un producto tal como lo entrega https://dummyjson.com/products */
export interface Producto {
  id: number
  title: string
  description: string
  category: string
  price: number
  discountPercentage: number
  rating: number
  stock: number
  brand?: string
  thumbnail: string
  images: string[]
}

/** Proyección ligera necesaria para las tarjetas y el botón de agregar del catálogo. */
export type ProductoCatalogo = Pick<
  Producto,
  'id' | 'title' | 'category' | 'price' | 'rating' | 'stock' | 'thumbnail'
>

/**
 * Respuesta paginada de DummyJSON.
 * - `total`: cuántos elementos hay en total para la consulta.
 * - `skip`: cuántos se saltaron (desplazamiento).
 * - `limit`: cuántos se pidieron por página.
 */
export interface RespuestaPaginada<T> {
  products: T[]
  total: number
  skip: number
  limit: number
}

/** Atajo para la respuesta de los endpoints de productos. */
export type RespuestaProductos = RespuestaPaginada<Producto>

/** Respuesta reducida del listado; el detalle sigue usando el producto completo. */
export type RespuestaCatalogo = RespuestaPaginada<ProductoCatalogo>

/** Colecciones de la tienda (menú principal y filtro "Colección"). */
export type ColeccionId = 'accesorios' | 'smartphones' | 'portatiles' | 'tablets' | 'todo'

/** Opciones del filtro "Ordenar". */
export type OrdenCatalogo = 'original' | 'precio-asc' | 'precio-desc' | 'nombre-asc'

/** Lo que la interfaz pide al catálogo. */
export interface ConsultaCatalogo {
  /** Texto a buscar. Vacío = sin búsqueda. */
  termino: string
  coleccion: ColeccionId
  orden: OrdenCatalogo
  /** Precio máximo en USD. `null` = sin límite. */
  precioMaximo: number | null
  /** Página empezando en 1. */
  pagina: number
  /** Productos por página. */
  porPagina: number
}
