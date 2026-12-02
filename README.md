# BdaySync

Organización de los regalos de cumpleaños de la oficina. Reparte por sorteo, dentro de cada equipo, quién organiza cada cumpleaños, y le da a cada organizador una pantalla para llevar la colecta (quién pagó, totales y costo del regalo).

- **Admins:** cargan equipos y personas, sortean, corrigen asignaciones y gestionan ajustes.
- **Organizadores:** personas con email cargado; ven solo los cumpleaños que organizan.
- Nadie ve nada de su propio regalo.

Diseño: `docs/superpowers/specs/2026-12-02-bdaysync-design.md`.

## Desarrollo

```bash
npm install
npm run dev            # servidor local
npm run check          # tipos + lint + tests
npm run test:emulator  # repositorio y reglas contra el emulador de Firestore (requiere Java 21+)
npm run build
```

## Puesta en marcha (una sola vez)

1. Crear un proyecto en [Firebase](https://console.firebase.google.com/) y registrar una app web.
2. **Authentication** → habilitar el proveedor **Google**.
3. **Firestore Database** → crear la base (modo producción).
4. Copiar la configuración web del proyecto en `src/firebase/config.ts`, y el id del proyecto en `.firebaserc`, `firebase.json` (`frame-src` de la CSP: `https://<proyecto>.firebaseapp.com`) y `.github/workflows/firebase-hosting.yml` (`projectId`).
5. Crear el primer administrador a mano en la consola de Firestore: colección `access`, documento con id `<tu-email-en-minúsculas>` y campos `email` (el mismo email) y `role` = `admin`.
6. Publicar las reglas de seguridad: `npx firebase deploy --only firestore:rules`.
7. En GitHub → Settings → Secrets → Actions, cargar `FIREBASE_SERVICE_ACCOUNT` con la clave JSON de una cuenta de servicio con permiso de deploy de Hosting.
8. Cada push a `main` corre lint, tests, emulador y build, y despliega. Agregar el dominio de Hosting en Authentication → Settings → Authorized domains si no aparece solo.

## Uso

1. **Equipos:** crear los equipos de la oficina.
2. **Personas:** cargar a cada persona con su cumpleaños (día y mes), equipo y email (opcional, para que pueda entrar). Marcas: *excluida de participar* (no se le festeja, no organiza, no aporta) y *excluida de organizar* (se le festeja y aporta).
3. **Sorteo:** elegir el año y sortear cada equipo. Se ve una vista previa antes de confirmar. "Completar" asigna solo lo que falta; "Volver a sortear" reasigna los cumpleaños futuros sorteados y respeta los cambios manuales.
4. **Mis cumpleaños:** cada organizador arma la lista de aportantes (toda la oficina menos el cumpleañero), marca quién pagó y carga el regalo.
