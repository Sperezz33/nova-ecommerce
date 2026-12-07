import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import './mediciones.css'

const CLAVE = 'nova:mediciones-rendimiento'

const VISTAS = [
  { ruta: '/', nombre: 'Inicio / catálogo' },
  { ruta: '/producto/1', nombre: 'Detalle del producto' },
  { ruta: '/favoritos', nombre: 'Favoritos' },
  { ruta: '/cuenta', nombre: 'Cuenta' },
] as const

const MODOS = [
  { id: 'mobile', nombre: 'Móvil' },
  { id: 'desktop', nombre: 'Escritorio' },
] as const

const METRICAS = [
  { id: 'lcp', nombre: 'LCP', unidad: 'ms', origen: 'Lighthouse / Chrome DevTools' },
  { id: 'cls', nombre: 'CLS', unidad: 'sin unidad', origen: 'Lighthouse / Chrome DevTools' },
  { id: 'inp', nombre: 'INP', unidad: 'ms', origen: 'web-vitals con interacción' },
  { id: 'tbt', nombre: 'TBT', unidad: 'ms', origen: 'Lighthouse; no equivale a INP' },
  { id: 'solicitudes', nombre: 'Solicitudes', unidad: 'cantidad', origen: 'Chrome DevTools · Network' },
  { id: 'bytes', nombre: 'Bytes transferidos', unidad: 'bytes', origen: 'Chrome DevTools · Network' },
] as const

type Campo = 'antes' | 'despues' | 'condiciones'
type Valor = Record<Campo, string>
type Registros = Record<string, Valor>

function leerRegistros(): Registros {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (!guardado) return {}

    const datos: unknown = JSON.parse(guardado)
    if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) return {}

    return datos as Registros
  } catch {
    return {}
  }
}

function claveDe(ruta: string, modo: string, metrica: string) {
  return `${ruta}:${modo}:${metrica}`
}

function idDeVista(ruta: string) {
  return ruta === '/' ? 'inicio' : ruta.split('/').filter(Boolean).join('-')
}

function nombreCampo(campo: Campo) {
  if (campo === 'despues') return 'Después'
  return campo === 'antes' ? 'Antes' : 'Condiciones'
}

export function RegistroMediciones() {
  const [registros, setRegistros] = useState<Registros>(leerRegistros)

  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(registros))
  }, [registros])

  const cambiar = (clave: string, campo: Campo, valor: string) => {
    setRegistros((actuales) => {
      const previo = actuales[clave] ?? { antes: '', despues: '', condiciones: '' }
      return { ...actuales, [clave]: { ...previo, [campo]: valor } }
    })
  }

  return (
    <section className="mediciones" aria-labelledby="mediciones-titulo">
      <nav className="migas" aria-label="Ruta">
        <ol>
          <li><Link to="/">Catálogo</Link></li>
          <li aria-current="page">Mediciones</li>
        </ol>
      </nav>
      <header className="mediciones__cabecera">
        <p className="sobretitulo">Grupo 6 · Rendimiento web</p>
        <h1 id="mediciones-titulo">Registro de mediciones</h1>
        <p>Ingresa tus resultados para comparar la versión integrada con la optimizada. Los campos empiezan vacíos y se guardan en este navegador.</p>
      </header>

      <div className="mediciones__nota">
        <strong>Origen de los datos.</strong> LCP y CLS pueden salir de Lighthouse en laboratorio. INP requiere observar interacciones con la biblioteca web-vitals; TBT es una métrica distinta y no reemplaza INP. No hay datos de campo disponibles en esta práctica.
      </div>

      {VISTAS.flatMap((vista) => MODOS.map((modo) => {
        const idVista = `${idDeVista(vista.ruta)}-${modo.id}`
        return (
        <section className="mediciones__vista" key={`${vista.ruta}-${modo.id}`} aria-labelledby={`vista-${idVista}`}>
          <h2 id={`vista-${idVista}`}>{vista.nombre} <code>{vista.ruta}</code> · {modo.nombre}</h2>
          <div className="mediciones__tabla-wrap">
            <table className="mediciones__tabla">
              <thead>
                <tr><th scope="col">Métrica / origen</th><th scope="col">Antes</th><th scope="col">Después</th><th scope="col">Condiciones</th></tr>
              </thead>
              <tbody>
                {METRICAS.map((metrica) => {
                  const clave = claveDe(vista.ruta, modo.id, metrica.id)
                  const valor = registros[clave] ?? { antes: '', despues: '', condiciones: '' }
                  return (
                    <tr key={metrica.id}>
                      <th scope="row"><strong>{metrica.nombre}</strong><span>{metrica.unidad} · {metrica.origen}</span></th>
                      {(['antes', 'despues', 'condiciones'] as const).map((campo) => (
                        <td key={campo}>
                          <label className="sr-only" htmlFor={`${clave}-${campo}`}>{nombreCampo(campo)} · {vista.nombre} · {modo.nombre} · {metrica.nombre}</label>
                          <input
                            id={`${clave}-${campo}`}
                            type={campo === 'condiciones' ? 'text' : 'number'}
                            min={campo === 'condiciones' ? undefined : 0}
                            step={metrica.id === 'cls' ? '0.001' : '1'}
                            placeholder={campo === 'condiciones' ? 'Dispositivo, red, caché…' : 'Ingresa el resultado'}
                            value={valor[campo]}
                            onChange={(evento) => cambiar(clave, campo, evento.target.value)}
                          />
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
        )
      }))}

      <p className="mediciones__limite">Los resultados dependen del dispositivo, la red, la caché y la ejecución. No se garantizan puntajes ni mejoras; la vista de referencia no mide Lighthouse.</p>
      <p className="mediciones__documento">El protocolo y los comandos están documentados en <code>docs/mediciones.md</code>.</p>
    </section>
  )
}
