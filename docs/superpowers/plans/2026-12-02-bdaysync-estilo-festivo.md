# Estilo festivo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cambiar la apariencia de BdaySync a la paleta "Pastel de cumpleaños" con el ícono "Regalo sync".

**Architecture:** Solo se cambian tokens en `src/styles/theme.css`, que se carga al final. Se suman unas pocas reglas para el menú lateral y el confeti. Agregamos el ícono SVG y sus PNG, y actualizamos los colores del manifiesto.

**Tech Stack:** CSS, SVG, sharp/Playwright para rasterizar PNG, React (Sidebar).

**Spec:** `docs/superpowers/specs/2026-12-02-bdaysync-estilo-festivo-design.md`

## Global Constraints
- Fondo `#fff6f8`, superficie `#efe8ff`, texto `#3d2856`, acento `#6a3fb0`.
- Radios: 8 / 14 / 20 px.
- Títulos en Baloo 2 y cuerpo en Archivo. La regla de ESLint de fuentes debe aceptar Baloo 2.
- Ícono: fondo ciruela, regalo blanco, moño y lazo en durazno, flechas en manteca.
- Sin modo oscuro, sin animaciones, sin cambios de lógica ni de textos.

## Review Focus
- El texto `--color-neutral-600` sobre el fondo lavanda debe mantener contraste AA (≥ 4.5:1). Se verifica con un script de contraste en la Task 1.
- El sidebar mobile (panel deslizable) tiene que seguir siendo legible con el nuevo fondo. Se verifica con una captura a 390 px en la Task 3.
- El ícono maskable debe tener el regalo dentro del 80 % central. Se verifica revisando la imagen en la Task 2.
- La CSP de `firebase.json` tiene que permitir Google Fonts para Baloo 2. Archivo ya se carga desde ahí; se verifica en la Task 1.
- Los tests del Sidebar no deben romperse con la imagen del logo, que tiene `alt=""`. Se verifica en la Task 2.

---

### Task 1: Paleta y tipografía
**Files:** Modify `src/styles/theme.css`, `eslint.config.js`.
- [ ] Reemplazar los tokens: escalas accent (ciruela), accent-2 (durazno) y neutros tintados de lavanda.
- [ ] Hacer el `@import` de Baloo 2 (600;700;800), con `--font-heading: "Baloo 2"`.
- [ ] Ajustar la regex de ESLint a `(?:Archivo|Baloo 2)`.
- [ ] Verificar: el script de contraste da AA para text/bg, accent/bg y neutral-600/surface. `npm run lint`, `npm test` y `npm run build` pasan.
- [ ] Commit.

### Task 2: Ícono y marca
**Files:** `public/icon.svg`, `public/icons/*.png`, `index.html`, `vite.config.ts`, `src/app/Sidebar.tsx`, `src/styles/theme.css`.
- [ ] Hacer el SVG "Regalo sync" en colores B y generar los PNG (192, 512, maskable 512 con un 10 % de margen, apple 180).
- [ ] Usar `theme_color` `#6a3fb0` y `background_color` `#fff6f8`, y aplicar ese meta theme-color.
- [ ] En el Sidebar, mostrar `<img className="sidebar-brand-logo" src="/icon.svg" alt="" />` antes del nombre.
- [ ] Verificar: `npm test` pasa y la imagen se revisa a ojo.
- [ ] Commit.

### Task 3: Toques festivos y revisión visual
**Files:** `src/styles/theme.css`.
- [ ] Menú: fondo lavanda; ítem activo en blanco con texto ciruela, redondeado y sin borde izquierdo.
- [ ] Confeti: franja SVG en data URI sobre el `h2` de la primera `.section` de Inicio, aplicada vía la clase `.section-festive`, que se agrega en `Home.tsx`.
- [ ] Verificar con capturas de Inicio, Personas y Mis cumpleaños a 1280 px y 390 px usando datos de memoria. Lint, test y build pasan.
- [ ] Commit, push a la rama y, con el OK del usuario, a `main`.
