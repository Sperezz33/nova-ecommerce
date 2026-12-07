# Arquitectura

## Visión general

```
main.tsx: BrowserRouter
└─ App.tsx
   └─ CarritoProvider                     useCarrito      ↔ nova:carrito
      └─ FavoritosProvider                useFavoritos    ↔ nova:favoritos
         └─ SesionProvider                useSesion       (token en memoria)
            ├─ Cabecera + MenuColecciones
            ├─ Routes
            │   ├─ /                Destacados + Catalogo
            │   ├─ /producto/:id    DetalleProducto
            │   ├─ /pago            Checkout
            │   ├─ /favoritos       Favoritos
            │   ├─ /cuenta          VistaCuenta
            │   └─ /mediciones      RegistroMediciones   ↔ nova:mediciones-rendimiento
            └─ PiePagina

Vistas → hooks y servicios de cada feature → services/api.ts → DummyJSON
```

- **Router**: cada URL decide la vista; la cabecera y el pie quedan fijos. Todas
  las vistas salvo la del catálogo se cargan de forma diferida (`lazy` + `Suspense`).
- **Proveedores**: conservan el estado al navegar entre rutas.
- **Interfaz**: componentes de cada funcionalidad. No hacen `fetch` directamente.
- **Hooks**: encapsulan el estado (por ejemplo cargando / éxito / error, la
  cancelación y el reintento).
- **Servicio HTTP** (`services/api.ts`): un solo lugar para la URL base, la
  codificación de parámetros y la comprobación de `response.ok`. `pedirJson`
  hace los GET y `enviarJson` los POST.
- **Contratos** (`types/`): tipos que comparten todos los grupos.

Detalle y favoritos comparten el `id` de `Producto`; el checkout consume el
carrito a través de `useBolsa`.

## Catálogo (grupo 1)

```
Cabecera (buscador) ─┐
MenuColecciones ─────┤
Destacados (banners) ┼→ useFiltrosCatalogo (App) ──filtros──→ Catalogo
BarraFiltros ────────┤          │                                │
PaginacionCatalogo ──┘          ↓                                ↓
                      localStorage                         useCatalogo
                  (nova:ultima-busqueda)                         │
                                                                 ↓
                                                obtenerProductos → DummyJSON
                                                                 │
                         EsqueletoCatalogo | ErrorCatalogo | SinResultados | TarjetaProducto[]
```

### Dónde vive cada estado

| Estado                                                | Dónde                     | Por qué                                                                    |
| ----------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------- |
| `texto`, `textoPrecio` (lo escrito)                   | `useFiltrosCatalogo`      | Cambia en cada tecla; no lanza peticiones.                                 |
| `filtros` (lo solicitado: término, colección, orden, precio, página) | `useFiltrosCatalogo` | Lo escrito pasa aquí tras 350 ms (o con Enter). Se guarda en `localStorage`. |
| respuesta / error                                     | `useCatalogo`             | Detalle de la red: la vista solo consume el resultado.                     |
| `cargando`                                            | derivado en `useCatalogo` | Es "la respuesta guardada no corresponde a la consulta actual".            |
| `intento`                                             | `useCatalogo`             | Contador que vuelve a disparar el efecto con **Reintentar**.               |

`useFiltrosCatalogo` se usa en `App.tsx` porque los filtros los cambian la
cabecera, el menú de colecciones, los banners y la barra de filtros.

### Cancelación de peticiones

Cada ejecución del efecto crea un `AbortController`. Si cambia la consulta o
`intento` (o el componente se desmonta), la limpieza llama a `abort()`. Una
petición abortada:

- rechaza con `AbortError`, y el `catch` la ignora (`if (signal.aborted) return`);
- nunca llama a `setRespuesta`, así que no puede cambiar el error ni el estado de carga.

Además, cada respuesta guarda la `clave` de la consulta que la originó. Si llega
una respuesta con otra clave, no se muestra.

### Endpoints usados

| Caso                                   | Petición                                                      |
| -------------------------------------- | ------------------------------------------------------------- |
| Todo el catálogo                       | `GET /products?limit=8&skip=8`                                |
| Una colección                          | `GET /products/category/mobile-accessories?limit=8&skip=0`    |
| Búsqueda en todo el catálogo           | `GET /products/search?q=phone&limit=8&skip=0`                 |
| Orden                                  | `&sortBy=price&order=asc` · `&sortBy=title&order=asc`         |
| Búsqueda + colección, o precio máximo  | Lista completa con `limit=0` y se filtra/pagina en el cliente |

`skip = (pagina - 1) * limit`. `total` viene en la respuesta y define
`totalPaginas = ceil(total / limit)`.

El listado pide solo `id,title,category,price,rating,stock,thumbnail`, los
campos que usan la tarjeta y el botón de bolsa. La ficha de producto conserva
su petición completa al abrir `/producto/:id`; reducir el catálogo no elimina
la descripción, la galería ni otros datos del detalle.

DummyJSON no combina búsqueda y categoría ni filtra por precio. Por eso, en esos
casos, `obtenerProductos` pide la lista completa y devuelve **la misma forma**
`{ products, total, skip, limit }`. Ni el hook ni la vista notan la diferencia.
