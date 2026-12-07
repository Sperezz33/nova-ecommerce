# Mediciones de rendimiento

Este protocolo compara el build de producción integrado con el mismo build después de una mejora. Mantiene la consulta del catálogo en 8 productos por página y usa DummyJSON en ambos casos. No use `npm run dev` para medir.

## Entorno y método

- Navegador observado en este equipo: Google Chrome **158.0.8127.38** en Windows. Comprueba la versión de tu equipo en `chrome://version` y anótala al completar resultados.
- Herramienta de laboratorio: Lighthouse **12.8.2**, lanzado por CLI en Chrome incógnito/headless.
- Navegador de auditoría: Headless Chrome **158.0.0.0** (`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ... HeadlessChrome/158.0.0.0`). En móvil, Lighthouse emula `moto g power (2022)` con user agent Android 11.
- Dispositivo móvil: emulación móvil de Lighthouse con throttling simulado (`mobile`, `simulate`).
- Escritorio: preset `desktop`, throttling `provided` (sin throttling simulado).
- Corridas: **3 por cada ruta y modo**. Reporta la mediana, no la mejor corrida.
- Cada auditoría inicia una sesión de Chrome aislada. Lighthouse limpia el almacenamiento y la caché antes de medir. Mantén el mismo equipo, versión de Chrome, red y dataset entre antes y después.
- Rutas: `/`, `/producto/1`, `/favoritos` y `/cuenta`. En `/favoritos`, el estado inicial sin favoritos se conserva en ambas comparaciones.

Lighthouse es una medición de laboratorio. Su **TBT** estima bloqueo del hilo principal durante esa corrida; no es **INP**. INP mide las interacciones durante la vida de la página y se debe observar con `web-vitals`. No hay suficientes datos de campo de usuarios reales para esta tienda.

## Reproducir Lighthouse

Desde la raíz del repositorio, instala dependencias, genera el build de producción e inicia la vista previa:

```bash
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Para repetir la comparación con los mismos builds, ejecuta primero el bloque anterior en `36a85a9` (base), detén el servidor con `Ctrl+C` y repítelo en `46a043a` (optimizado):

```bash
git switch --detach 36a85a9
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

```bash
git switch --detach 46a043a
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Al terminar, detén `preview` con `Ctrl+C` y vuelve a tu rama de trabajo con `git switch grupo-6/validar-registros-mediciones`.

En Chrome incógnito, abre `http://127.0.0.1:4173/`. Abre DevTools con **F12**, elige **Lighthouse** (si no aparece, búscala en **»**) y ejecuta una auditoría de rendimiento en modo móvil. Repite tres veces y anota LCP, CLS y TBT de cada informe. Haz lo mismo en escritorio y para `/producto/1`, `/favoritos` y `/cuenta`. Calcula la mediana de cada métrica por ruta y modo. Mantén el mismo equipo, red, estado de caché y configuración para comparar antes y después. No es necesario guardar los informes individuales.

## Medir INP

En cada ruta y corrida, abre DevTools → Console en el mismo Chrome, recarga la vista, instala el medidor y realiza el mismo conjunto de interacciones (por ejemplo, enfocar y escribir en el buscador, cambiar una colección y abrir/cerrar la bolsa). Anota el INP en ms después de cada corrida y usa la mediana de tres. La consola reporta cambios cuando se registra una interacción más lenta; espera a completar el conjunto antes de copiar el valor.

```js
const script = document.createElement('script');
script.src = 'https://unpkg.com/web-vitals@4/dist/web-vitals.attribution.iife.js';
script.onload = () => webVitals.onINP(console.log, { reportAllChanges: true });
document.head.appendChild(script);
```

Se registró una muestra exploratoria en cada vista del build optimizado. Solo se hizo una corrida por vista y las interacciones fueron distintas; estos valores no son medianas ni se deben comparar entre sí. El viewport varió al acoplar DevTools.

| Vista | INP observado (ms) | Interacción observada | Corridas |
| --- | ---: | --- | ---: |
| `/` | 40 | Escritura en el buscador del catálogo | 1 |
| `/producto/1` | 48 | Clic en «Agregar» | 1 |
| `/favoritos` | 8 | Clic en «Explorar colección» sin favoritos guardados | 1 |
| `/cuenta` | 24 | Clic y escritura en el buscador del encabezado | 1 |

Estos valores son laboratorio con interacciones elegidas, no estadística de campo. No hay suficientes datos de usuarios reales para informar INP de campo. El codelab oficial explica la medición y sus límites: [Medir INP con web-vitals](https://web.dev/codelabs/measuring-inp). Ver también [Web Vitals](https://web.dev/articles/vitals).

## Solicitudes, bytes y percepción

En DevTools → Network, recarga con la caché desactivada y registra por separado el número de solicitudes y los bytes transferidos (incluye la columna `Transferred`). Usa el mismo viewport, red, caché y estado de la aplicación para ambas versiones. Las solicitudes y los bytes describen trabajo de red; no son LCP ni CLS. Para revisar el candidato a LCP, mira Lighthouse/Performance y no apliques `loading="lazy"` a la imagen principal. Las imágenes del catálogo ya reservan `width`/`height` y usan `loading="lazy"` fuera de la portada; las de la portada reservan dimensiones.

## Resultado medido: división de rutas

| Build | JS de entrada | Gzip de entrada | Diferencia frente a base |
| --- | ---: | ---: | ---: |
| Base integrada, antes de `React.lazy` | 421,82 kB | 130,87 kB | — |
| Después, chunk inicial de `/` | 287,34 kB | 90,94 kB | −134,48 kB (−31,9 %) · −39,93 kB gzip (−30,5 %) |

Los números salen de `npm run build` (Vite 8.4.1), no de Lighthouse ni de una impresión visual. Tras la mejora, el código de las vistas se descarga al entrar a su ruta: detalle 4,47 kB, favoritos 2,39 kB, cuenta 3,86 kB, checkout 126,39 kB y registro 4,15 kB (tamaños sin gzip). La mejora compara el JS requerido al abrir `/`; el código total de todas las rutas sigue existiendo en el build.

El catálogo conserva los mismos 8 productos por página, pero reduce la proyección de **11 a 7 campos**. Antes solicitaba `id,title,description,category,price,discountPercentage,rating,stock,brand,thumbnail,images`; ahora solicita `id,title,category,price,rating,stock,thumbnail`. Los 7 campos mantienen la tarjeta y el agregado a la bolsa; la ficha continúa pidiendo los datos completos al abrirse. El número de campos cambió de 11 a 7; los bytes transferidos de esta respuesta aún requieren una medición en DevTools, así que no se atribuye una reducción en bytes todavía.

Se comparó el build base de la revisión `36a85a9` (antes de las optimizaciones del grupo 6) con el build optimizado `46a043a`. Ambos usan el mismo `package-lock.json`, dataset y tamaño de página; cada vista/modo tuvo tres auditorías Lighthouse y se reporta la mediana. Los informes individuales no se conservaron; esta página contiene las medianas de las 48 corridas (4 vistas × 2 modos × 2 builds × 3 corridas). Lighthouse es laboratorio y no hay datos de campo suficientes para informar INP de usuarios reales. Las muestras exploratorias de INP del build optimizado que aparecen arriba no son una mediana ni una comparación antes/después.

| Vista | Modo | LCP antes / después (ms) | CLS antes / después | INP de campo antes / después | TBT antes / después (ms) | Condiciones |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `/` | móvil | 3661,3 / 3048,6 | 0,0000 / 0,0000 | — / — | 220,0 / 0,0 | Tres corridas; Lighthouse móvil simulado |
| `/` | escritorio | 1738,6 / 1128,0 | 0,0100 / 0,0100 | — / — | 0,0 / 0,0 | Tres corridas; preset desktop |
| `/producto/1` | móvil | 3984,1 / 3811,2 | 0,0100 / 0,0000 | — / — | 293,0 / 0,0 | Tres corridas; Lighthouse móvil simulado |
| `/producto/1` | escritorio | 1149,6 / 1471,8 | 0,0100 / 0,4000 | — / — | 0,0 / 0,0 | Tres corridas; CLS del build optimizado requiere revisión |
| `/favoritos` | móvil | 2697,7 / 2736,1 | 0,0000 / 0,0000 | — / — | 89,2 / 0,0 | Tres corridas; Lighthouse móvil simulado |
| `/favoritos` | escritorio | 840,1 / 913,1 | 0,0100 / 0,1100 | — / — | 0,0 / 0,0 | Tres corridas; CLS del build optimizado requiere revisión |
| `/cuenta` | móvil | 2690,5 / 2694,4 | 0,0000 / 0,0000 | — / — | 44,0 / 0,0 | Tres corridas; Lighthouse móvil simulado |
| `/cuenta` | escritorio | 845,0 / 880,8 | 0,0300 / 0,3500 | — / — | 0,0 / 0,0 | Tres corridas; CLS del build optimizado requiere revisión |

| Vista | Modo | Solicitudes antes / después | Bytes antes / después | Condiciones |
| --- | --- | ---: | ---: | --- |
| `/` | móvil | 15 / 15 | 239594 / 198932 | Bytes transferidos medidos por Lighthouse |
| `/` | escritorio | 18 / 18 | 263058 / 222434 | Bytes transferidos medidos por Lighthouse |
| `/producto/1` | móvil | 9 / 11 | 248991 / 211970 | El chunk diferido añade solicitudes y reduce bytes |
| `/producto/1` | escritorio | 9 / 11 | 248997 / 211967 | El chunk diferido añade solicitudes y reduce bytes |
| `/favoritos` | móvil | 7 / 9 | 183558 / 146007 | El chunk diferido añade solicitudes y reduce bytes |
| `/favoritos` | escritorio | 7 / 9 | 183558 / 146007 | El chunk diferido añade solicitudes y reduce bytes |
| `/cuenta` | móvil | 7 / 8 | 183558 / 145433 | El chunk diferido añade una solicitud y reduce bytes |
| `/cuenta` | escritorio | 7 / 8 | 183558 / 145433 | El chunk diferido añade una solicitud y reduce bytes |

## Fuentes

- [Web Vitals](https://web.dev/articles/vitals)
- [React `lazy`](https://react.dev/reference/react/lazy)
- [Selección de campos en DummyJSON](https://dummyjson.com/docs/products)
- [Lighthouse CLI](https://github.com/GoogleChrome/lighthouse#using-the-node-cli)

## Resultados Lighthouse del build optimizado

Corridas ejecutadas en builds locales de producción con Lighthouse 12.8.2 y tres corridas por ruta/modo. La tabla siguiente muestra solo las medianas del build optimizado; la comparación antes/después está arriba. No se conservaron los reportes individuales. LCP y TBT están en ms; CLS no tiene unidad; solicitudes y bytes son medianas de los recursos registrados por Lighthouse.

| Vista | Modo | LCP mediana (ms) | CLS mediana | TBT mediana (ms) | Solicitudes mediana | Transferidos mediana (bytes) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `/` | Móvil | 3048,6 | 0,0000 | 0,0 | 15 | 198932 |
| `/` | Escritorio | 1128,0 | 0,0100 | 0,0 | 18 | 222434 |
| `/producto/1` | Móvil | 3811,2 | 0,0000 | 0,0 | 11 | 211970 |
| `/producto/1` | Escritorio | 1471,8 | 0,4000 | 0,0 | 11 | 211967 |
| `/favoritos` | Móvil | 2736,1 | 0,0000 | 0,0 | 9 | 146007 |
| `/favoritos` | Escritorio | 913,1 | 0,1100 | 0,0 | 9 | 146007 |
| `/cuenta` | Móvil | 2694,4 | 0,0000 | 0,0 | 8 | 145433 |
| `/cuenta` | Escritorio | 880,8 | 0,3500 | 0,0 | 8 | 145433 |

Estos números describen este entorno de laboratorio y no usuarios reales. INP no lo calcula Lighthouse CLI; TBT no se presenta como sustituto. La tabla deja INP de campo sin valor porque no hay suficientes visitas reales con interacciones para obtener una muestra representativa. Las cuatro muestras exploratorias de INP están arriba; al ser una sola por vista, solo del build optimizado y con interacciones distintas, no completan una comparación antes/después. El LCP móvil de inicio bajó de 3661,3 a 3048,6 ms y el LCP de escritorio bajó de 1738,6 a 1128,0 ms. En `/producto/1` de escritorio, en cambio, el LCP subió de 1149,6 a 1471,8 ms y CLS de 0,01 a 0,40; en `/favoritos` y `/cuenta` de escritorio también aumentó CLS. Las rutas internas transfieren menos bytes pero realizan más solicitudes por la división de código. Esos resultados requieren investigación y no se presentan como una mejora uniforme.
