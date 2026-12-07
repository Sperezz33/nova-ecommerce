import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { Cabecera } from '../components/Cabecera'
import { PiePagina } from '../components/PiePagina'
import { useIrAlCatalogo } from '../components/useIrAlCatalogo'
import { Catalogo } from '../features/catalogo/Catalogo'
import { Destacados } from '../features/catalogo/Destacados'
import { MenuColecciones } from '../features/catalogo/MenuColecciones'
import { useFiltrosCatalogo } from '../features/catalogo/useFiltrosCatalogo'
import { CarritoProvider } from '../features/carrito/CarritoProvider'
import { BotonBolsa } from '../features/carrito/BotonBolsa'
import { BotonCuenta } from '../features/cuenta/BotonCuenta'
import { SesionProvider } from '../features/cuenta/SesionProvider'
import { EnlaceFavoritos } from '../features/detalle/EnlaceFavoritos'
import { FavoritosProvider } from '../features/detalle/FavoritosProvider'

const Checkout = lazy(() => import('../features/checkout/Checkout').then((modulo) => ({ default: modulo.Checkout })))
const VistaCuenta = lazy(() => import('../features/cuenta/VistaCuenta').then((modulo) => ({ default: modulo.VistaCuenta })))
const DetalleProducto = lazy(() => import('../features/detalle/DetalleProducto').then((modulo) => ({ default: modulo.DetalleProducto })))
const Favoritos = lazy(() => import('../features/detalle/Favoritos').then((modulo) => ({ default: modulo.Favoritos })))
const RegistroMediciones = lazy(() => import('../features/mediciones/RegistroMediciones').then((modulo) => ({ default: modulo.RegistroMediciones })))

/**
 * Raíz de la aplicación.
 * Los filtros del catálogo viven aquí porque los usan la cabecera, el menú,
 * los banners y el propio catálogo. El router (grupo 4) está en main.tsx,
 * por encima de App; el carrito (grupo 2), los favoritos (grupo 4) y la
 * sesión (grupo 5) envuelven las rutas para conservar estado al navegar.
 */
export default function App() {
  const control = useFiltrosCatalogo()
  // Grupo 4: el buscador lleva al catálogo desde cualquier ruta (en /pago no existe #catalogo).
  const irAlCatalogo = useIrAlCatalogo()
  const { pathname } = useLocation()

  return (
    // Grupo 2: el carrito envuelve todas las vistas (cabecera, catálogo y checkout).
    <CarritoProvider>
      {/* Grupo 4: favoritos dentro del carrito, por encima de cabecera, rutas y pie. */}
      <FavoritosProvider>
        {/* Grupo 5: sesión en memoria, junto a los otros proveedores. */}
        <SesionProvider>
          <Cabecera
            acciones={
              <>
                {/* Grupo 4: acceso a favoritos, a la izquierda de la bolsa. */}
                <EnlaceFavoritos />
                <BotonBolsa />
                {/* Grupo 5: acceso a /cuenta. */}
                <BotonCuenta />
              </>
            }
            termino={control.texto}
            alEscribir={(termino) => {
              control.escribirEnTienda(termino)
              // En otra página (/producto/15…) hay que volver a "/" para ver resultados.
              // En "/" no bajamos en cada tecla: eso queda para el Enter.
              if (pathname !== '/') irAlCatalogo()
            }}
            alBuscar={(termino) => {
              control.buscarEnTienda(termino)
              irAlCatalogo()
            }}
          >
            <MenuColecciones activa={control.filtros.coleccion} alElegir={control.cambiarColeccion} />
          </Cabecera>

          <main id="inicio" className="contenedor">
            {/* Grupo 4: cada URL decide qué vista se dibuja; la cabecera y el pie quedan fijos. */}
            <Suspense fallback={<p className="aviso" role="status">Cargando vista…</p>}>
              <Routes>
                <Route
                  path="/"
                  element={
                    <>
                      <Destacados alElegir={control.mostrarColeccion} />
                      <Catalogo control={control} />
                    </>
                  }
                />
                <Route path="/producto/:id" element={<DetalleProducto />} />
                <Route path="/pago" element={<Checkout />} />
                <Route path="/favoritos" element={<Favoritos />} />
                <Route path="/cuenta" element={<VistaCuenta />} />
                <Route path="/mediciones" element={<RegistroMediciones />} />
              </Routes>
            </Suspense>
          </main>

          <PiePagina />
        </SesionProvider>
      </FavoritosProvider>
    </CarritoProvider>
  )
}
