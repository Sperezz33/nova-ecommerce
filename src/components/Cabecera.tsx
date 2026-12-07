import type { FormEvent, ReactNode } from 'react'
import { Logo } from './Logo'
import { IconoLupa } from './IconoLupa'

interface Props {
  /** Texto del buscador (lo comparte con la barra del catálogo). */
  termino: string
  /** Se llama en cada tecla. */
  alEscribir: (termino: string) => void
  /** Se llama al dar Enter. */
  alBuscar: (termino: string) => void
  children?: ReactNode
  acciones?: ReactNode
}

export function Cabecera({ termino, alEscribir, alBuscar, children, acciones }: Props) {
  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    alBuscar(termino)
  }

  return (
    <header className="cabecera">
      <div className="barra-superior">
        <div className="contenedor barra-superior__fila">
          <span>Compra de práctica · Precios en USD</span>
          <a href="https://github.com/Sperezz33/nova-ecommerce#readme" target="_blank" rel="noreferrer">
            Proyecto del curso / 6 exposiciones
          </a>
        </div>
      </div>

      <div className="contenedor cabecera__fila">
        <Logo />
        <form className="cabecera__buscador" role="search" onSubmit={enviar}>
          <IconoLupa />
          <input
            type="text"
            aria-label="Buscar en la tienda"
            placeholder="Busca un producto, una marca…"
            value={termino}
            onChange={(e) => alEscribir(e.target.value)}
          />
        </form>
        <div className="cabecera__acciones">{acciones}</div>
      </div>

      {children}
    </header>
  )
}
