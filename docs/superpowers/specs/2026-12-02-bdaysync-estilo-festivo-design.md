# BdaySync — estilo festivo (paleta B + ícono 2)

**Intención.** La app es de cumpleaños y hoy se ve gris y genérica (tema provisorio). Queremos que se sienta alegre, sin perder lo legible para trabajar (tablas, formularios, colectas).

**Elegido por el usuario:** paleta **B · Pastel de cumpleaños** e ícono **2 · Regalo sync** (ver propuestas: https://claude.ai/artifact/HMbd5E2V2kzgmCVt3iDc3z).

## Enfoques considerados
- **Solo cambiar tokens en `theme.css`** (elegido): toda la app ya lee los colores de variables CSS, así que cambiar los tokens recolorea todo sin tocar componentes. Riesgo bajo.
- Rediseño de componentes (tarjetas nuevas, confeti en cada pantalla): más vistoso pero mucho más trabajo y riesgo; se puede hacer después.
- Librería de UI externa: descartado, choca con el sistema de estilos actual.

## Qué cambia
1. **Colores (`src/styles/theme.css`)**
   - Fondo `#fff6f8` (rosa muy claro), superficies lavanda `#efe8ff`, texto ciruela oscuro `#3d2856`.
   - Acento principal ciruela `#6a3fb0` (botones, links, foco; contraste ≥ 6:1 sobre el fondo).
   - Acento 2: durazno/coral para destacar fechas; menta y manteca para estados (pagado/pendiente) vía las escalas `--color-accent-2-*` y neutros tintados de lavanda.
   - Radios más redondeados: 8 / 14 / 20 px.
2. **Tipografía**: títulos en **Baloo 2** (redonda, festiva); el cuerpo sigue en Archivo para legibilidad. Se carga desde Google Fonts en `theme.css` y se agrega Baloo 2 a la regla de ESLint de fuentes permitidas.
3. **Menú lateral**: fondo lavanda, nombre "BdaySync" en ciruela con el ícono del regalo al lado; el ítem activo en blanco con texto ciruela (como el mockup).
4. **Ícono "Regalo sync"** en colores B: fondo ciruela, regalo blanco con moño durazno, flechas manteca.
   - `public/icon.svg` nuevo, y los PNG `icon-192`, `icon-512`, `icon-maskable-512` (con margen de seguridad) y `apple-touch-icon-180` generados desde el SVG.
   - `theme_color` / `background_color` del manifiesto (`vite.config.ts`) y `<meta name="theme-color">` en `index.html` pasan a ciruela / rosa claro.
5. **Toque festivo**: una franja chica de confeti (SVG decorativo, solo CSS) arriba del título de Inicio. Nada animado por ahora.

## No incluye
- Confeti animado al sortear o completar una colecta (queda como idea para después).
- Modo oscuro (la app hoy no lo tiene).
- Cambios de textos, pantallas o lógica.

## Criterio de éxito
- Todas las pantallas se ven con la paleta nueva y se leen bien (contraste AA en texto).
- El ícono nuevo aparece en la pestaña y al instalar la app en el celular.
- Lint, tests y build pasan; se revisa con capturas en escritorio y celular antes de publicar.

## A criterio del que implementa
- Tonos exactos intermedios de las escalas 100–900, mientras respeten el contraste.
- Diseño exacto de la franja de confeti.
