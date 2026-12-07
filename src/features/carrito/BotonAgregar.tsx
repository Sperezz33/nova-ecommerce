import type { ProductoEnCarrito } from './tipos'
import { useCarrito } from './contextoCarrito'

/**
 * Botón "Agregar" de la tarjeta del catálogo. Se pasa por la prop `acciones`.
 * Si ya están en la bolsa todas las unidades en stock, se deshabilita y lo dice.
 */
export function BotonAgregar({ producto }: { producto: ProductoEnCarrito }) {
  const { agregar, cantidadDe } = useCarrito()
  const agotado = producto.stock <= 0
  const enTope = !agotado && cantidadDe(producto.id) >= producto.stock

  const etiqueta = agotado
    ? `${producto.title} está agotado`
    : enTope
      ? `Ya tienes las ${producto.stock} unidades disponibles de ${producto.title}`
      : `Añadir ${producto.title} a la bolsa`

  return (
    <button
      type="button"
      className="boton boton--naranja boton-agregar"
      aria-label={etiqueta}
      title={enTope ? 'Ya tienes todo el stock en tu bolsa' : undefined}
      disabled={agotado || enTope}
      onClick={() => agregar(producto)}
    >
      {agotado ? 'Agotado' : enTope ? 'Máximo en bolsa' : 'Agregar'}
    </button>
  )
}
