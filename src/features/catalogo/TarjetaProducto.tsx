import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { ProductoCatalogo } from '../../types/producto'
import { formatearPrecio } from '../../components/formato'
import { nombreCategoria } from './colecciones'
import './tarjeta.css'

/** Calificación desde la que un producto lleva la etiqueta "Favorito del catálogo". */
const CALIFICACION_FAVORITO = 4.5

interface Props {
  producto: ProductoCatalogo
  /**
   * Espacio junto al precio para botones de otros grupos
   * (grupo 2: Agregar a la bolsa).
   */
  acciones?: ReactNode
  /**
   * Espacio en la esquina superior derecha de la imagen
   * (grupo 4: botón de favorito, opcional).
   */
  sobreImagen?: ReactNode
}

/**
 * Tarjeta del catálogo. No sabe nada de carrito ni de favoritos:
 * cada grupo crea su componente en su carpeta y lo pasa por `acciones` o
 * `sobreImagen` desde Catalogo.tsx, sin editar este archivo.
 */
export function TarjetaProducto({ producto, acciones, sobreImagen }: Props) {
  return (
    <article className="tarjeta">
      <div className="tarjeta__imagen">
        {producto.rating >= CALIFICACION_FAVORITO && (
          <span className="tarjeta__insignia">Favorito del catálogo</span>
        )}
        {sobreImagen && <div className="tarjeta__sobre-imagen">{sobreImagen}</div>}
        {/* Grupo 4: la imagen también abre la ficha. Es un atajo para el ratón: se saca
            del orden del teclado y del lector de pantalla porque el título ya es el mismo enlace. */}
        <Link
          to={`/producto/${producto.id}`}
          className="tarjeta__enlace-imagen"
          tabIndex={-1}
          aria-hidden="true"
        >
          <img src={producto.thumbnail} alt={producto.title} loading="lazy" width={300} height={300} />
        </Link>
      </div>
      <div className="tarjeta__meta">
        <span>{nombreCategoria(producto.category)}</span>
        <span aria-label={`Calificación ${producto.rating.toFixed(2)} de 5`}>
          ★ {producto.rating.toFixed(2)}
        </span>
      </div>
      <h3 className="tarjeta__titulo">
        {/* Grupo 4: enlace a la ficha solo en el título (la tarjeta tiene botones dentro). */}
        <Link to={`/producto/${producto.id}`}>{producto.title}</Link>
      </h3>
      <div className="tarjeta__pie">
        <p className="tarjeta__precio">{formatearPrecio(producto.price)}</p>
        {acciones && <div className="tarjeta__acciones">{acciones}</div>}
      </div>
    </article>
  )
}
