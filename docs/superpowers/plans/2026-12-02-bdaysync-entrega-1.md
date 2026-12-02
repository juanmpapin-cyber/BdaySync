# BdaySync — Entrega 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web (PWA) para cargar equipos y personas de la oficina, sortear por equipo quién organiza cada cumpleaños, corregir asignaciones a mano y que cada organizador lleve la colecta de sus cumpleaños.

**Architecture:** SPA React + Firestore sin servidor propio. La lógica de negocio (sorteo, elegibilidad, efectos de editar una persona, totales de la colecta) vive en funciones puras en `src/domain/`. La persistencia pasa por una interfaz `BdayRepository` con implementación en memoria (tests) y Firestore (producción). La seguridad está en `firestore.rules`, probada contra el emulador.

**Tech Stack:** React 19, Vite 8, TypeScript 5.9 (strict), Firebase 12 (Auth Google, Firestore, Hosting), Zustand 5, react-router-dom 7, ulid, lucide-react, Vitest 5 + Testing Library, vite-plugin-pwa, firebase-tools 15.34.0.

**Spec:** `docs/superpowers/specs/2026-12-02-bdaysync-design.md`

**Referencia:** TravelApp, clonado en `/home/user/travelapp`. **Solo lectura**: se copian archivos de ahí a BdaySync. Nunca se modifica, se commitea ni se pushea nada en TravelApp.

## Global Constraints

- Todo el texto de la interfaz está en **español neutro**, sin voseo ("Ingresa", "Guarda", "Elige"; nunca "Ingresá", "Guardá"), y vive en `src/copy/es.ts`.
- Mismas versiones de dependencias que `/home/user/travelapp/package.json`, sin `leaflet` ni `@types/leaflet`.
- `tsconfig.json` y `eslint.config.js` copiados de TravelApp, sin relajar ninguna opción. Eso incluye la regla de ESLint que prohíbe colores hex y valores en px escritos a mano: se usan los tokens de `src/styles/`.
- Ids con `ulid()`, salvo las celebraciones: `celebrationId(year, personId)` = `` `${year}_${personId}` ``.
- Los emails se guardan y se comparan normalizados con `normalizeEmail` (trim + minúsculas).
- Fechas: `YYYY-MM-DD` (string). Timestamps: ISO (`new Date().toISOString()`).
- Nadie organiza su propio cumpleaños. Solo organiza alguien del **mismo equipo**. Aporta **toda la oficina**, salvo el cumpleañero y los excluidos de participar.
- La app **nunca** muestra el organizador ni la colecta de la celebración propia del usuario logueado, aunque sea admin. En su lugar dice "Tu cumpleaños — oculto".
- Estilo visual provisorio: los estilos base de TravelApp con un tema neutro. La identidad visual se define después.
- `npm run check` (tsc + lint + tests) en verde al final de cada tarea.

## Review Focus

1. **El admin cumpleañero.** En Inicio, en el listado del Sorteo, en la vista previa y en la edición manual no debe aparecer quién organiza su cumpleaños. Tests en las Tareas 9, 11 y 12.
2. **Emails con mayúsculas o espacios** (`" Ana@Empresa.com"`). Tienen que dar acceso y emparejar con el login igual que `ana@empresa.com`. Tests en las Tareas 2 y 6.
3. **Fechas raras.** Un cumpleaños el 29/2 se festeja el 28/2 en años no bisiestos. Fechas imposibles como 31/2 o 31/4 se rechazan en el formulario. Tests en las Tareas 2 y 10.
4. **Equipos sin organizadores posibles** (0 o 1 persona, o todos excluidos). El sorteo termina sin colgarse, deja celebraciones "sin organizador" y avisa. Test en la Tarea 3.
5. **Quitar admins.** No se puede quitar el último admin, ni puede un admin quitarse a sí mismo. Test en la Tarea 13.

---

## Estructura de archivos

```
src/
  main.tsx, test/setup.ts                       (copiados y adaptados)
  firebase/config.ts                            proyecto Firebase de BdaySync
  auth/authProvider.ts, firebaseAuthProvider.ts (copiados)
  copy/es.ts                                    todos los textos
  domain/
    types.ts         Team, Person, Celebration, Collection, Access, Settings
    birthday.ts      fechas, ids, emails, validación de cumpleaños
    eligibility.ts   quién se festeja, quién organiza, quién aporta
    rng.ts           generador con semilla
    draw.ts          sorteo por equipo
    personEffects.ts qué pasa con las celebraciones al editar una persona
    collection.ts    totales y sincronización de aportantes
    visibility.ts    ocultar la celebración propia
  data/
    repository.ts            interfaz BdayRepository + WriteOp
    memoryRepository.ts      implementación en memoria
    firestoreRepository.ts   implementación Firestore
    repositoryContract.ts    suite compartida por ambas
    *.emulator.test.ts       contrato y reglas contra el emulador
  store/
    authStore.ts     (copiado)
    sessionStore.ts  rol del usuario: admin | member | none
    dataStore.ts     equipos, personas, celebraciones del año, ajustes y acciones
  app/   App.tsx, Layout.tsx, Sidebar.tsx, Login.tsx, NoAccess.tsx, Toast.tsx,
         ErrorBoundary.tsx, UpdateBanner.tsx, OfflineBanner.tsx, pwa.ts,
         chunkReload.ts, screens.ts, drawers/*
  screens/ Home.tsx, People.tsx, Teams.tsx, Draw.tsx, MyBirthdays.tsx,
           MyBirthdayDetail.tsx, Settings.tsx
  ui/    copiados de TravelApp (Button, Field, Drawer, Toggle, Seg, Tag,
         EmptyState, Icon, format, useOnline)
  styles/ modernist.css, app.css, theme.css (neutro)
firestore.rules, firebase.json, .firebaserc, .github/workflows/firebase-hosting.yml
```

---

### Task 1: Esqueleto del proyecto

**Files:**
- Create: `package.json`, `index.html`, `vite.config.ts`, `vitest.emulator.config.ts`, `tsconfig.json`, `eslint.config.js`, `.gitignore`, `public/icon.svg`, `public/icons/*`
- Create: `src/main.tsx`, `src/test/setup.ts`, `src/firebase/config.ts`, `src/auth/*`, `src/store/authStore.ts`, `src/ui/*`, `src/styles/*`, `src/app/{ErrorBoundary,Toast,UpdateBanner,OfflineBanner,pwa,chunkReload}.tsx|ts`, `src/copy/es.ts`, `src/app/App.tsx`, `src/app/Login.tsx`
- Test: `src/app/App.test.tsx` y los tests copiados de los archivos copiados

**Interfaces:**
- Produces: `useAuthStore` (igual que TravelApp: `status: 'loading'|'signedOut'|'signedIn'`, `user: AppUser|null`, `signInWithGoogle()`, `signOut()`); `copy` en `src/copy/es.ts`; los componentes de `src/ui/`; `db` y `auth` en `src/firebase/config.ts`.

- [ ] **Step 1:** Copiar desde `/home/user/travelapp` los archivos de la lista, junto con sus `*.test.*`. Adaptarlos así:
  - `package.json`: `"name": "bdaysync"`, sin leaflet.
  - `vite.config.ts`: manifest con `name`/`short_name` `'BdaySync'` y `description` `'Organización de regalos de cumpleaños'`.
  - `src/copy/es.ts`: solo `brand: { name: 'BdaySync', tagline: 'Cumpleaños del equipo' }`, `login` y `nav`.
  - `src/styles/theme.css`: reemplazar el tema Peach Fuzz por tokens neutros (gris/azul).
  - `src/firebase/config.ts`: mismo código, con valores de proyecto **provisionales** (`projectId: 'bdaysync-dev'`); los reales llegan en la Tarea 14.
  - `firebase.json` y workflow todavía no.
- [ ] **Step 2:** Escribir `src/app/App.test.tsx`: con el auth en `signedOut` se ve el botón `copy.login.signIn` ("Ingresar con Google"), y con `loading` se ve `copy.login.loading`.
- [ ] **Step 3:** Copiar y recortar `App.tsx` y `Login.tsx` de TravelApp para que solo rendericen Login y un placeholder cuando hay sesión.
- [ ] **Step 4:** Ejecutar `npm install && npm run check`. Esperado: todo en verde.
- [ ] **Step 5:** Commit: `chore: esqueleto de BdaySync sobre la base de TravelApp`.

---

### Task 2: Tipos de dominio y fechas

**Files:**
- Create: `src/domain/types.ts`, `src/domain/birthday.ts`
- Test: `src/domain/birthday.test.ts`

**Interfaces:**
- Produces: los tipos `Id`, `Timestamps`, `Team`, `Person`, `Celebration`, `Collection`, `Contributor`, `Access`, `Settings`, exactamente como en la §5 y la §8 del spec, más `Contributor = { name: string; paid: boolean; amount?: number }` y `needsReview?: boolean` en `Celebration`.
  - `celebrationDate(year: number, b: { month: number; day: number }): string`
  - `celebrationId(year: number, personId: Id): string`
  - `isValidBirthday(b: { month: number; day: number }): boolean` (acepta 29/2)
  - `normalizeEmail(email: string): string`
  - `daysBetween(from: string, to: string): number`
  - `nowIso(): string`

- [ ] **Step 1: Tests**
```ts
expect(celebrationDate(2027, { month: 2, day: 29 })).toBe('2027-02-28');
expect(celebrationDate(2028, { month: 2, day: 29 })).toBe('2028-02-29');
expect(celebrationDate(2027, { month: 12, day: 3 })).toBe('2027-12-03');
expect(celebrationId(2027, 'p1')).toBe('2027_p1');
expect(isValidBirthday({ month: 2, day: 29 })).toBe(true);
expect(isValidBirthday({ month: 2, day: 30 })).toBe(false);
expect(isValidBirthday({ month: 4, day: 31 })).toBe(false);
expect(isValidBirthday({ month: 13, day: 1 })).toBe(false);
expect(normalizeEmail('  Ana@Empresa.COM ')).toBe('ana@empresa.com');
expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
```
- [ ] **Step 2:** Ejecutar `npx vitest run src/domain/birthday.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. `daysBetween` calcula en UTC para que el horario de verano no corra un día.
- [ ] **Step 4:** Ejecutar el mismo comando. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: tipos de dominio y fechas de cumpleaños`.

---

### Task 3: Elegibilidad y sorteo

**Files:**
- Create: `src/domain/eligibility.ts`, `src/domain/rng.ts`, `src/domain/draw.ts`
- Test: `src/domain/eligibility.test.ts`, `src/domain/draw.test.ts`

**Interfaces:**
- Consumes: los tipos y helpers de la Tarea 2.
- Produces:
  - `isCelebrated(p: Person): boolean`: `active && !excludedFromParticipating`.
  - `canOrganize(p: Person): boolean`: `isCelebrated(p) && !excludedFromOrganizing`.
  - `isContributor(p: Person): boolean`: igual que `isCelebrated`.
  - `seededRng(seed: number): () => number` (mulberry32).
  - `drawTeam(input: DrawInput, rng: () => number): DrawResult`
```ts
interface DrawInput {
  year: number; teamId: Id;
  people: Person[];          // todas las personas del equipo
  existing: Celebration[];   // celebraciones del equipo en ese año
  mode: 'fill' | 'redraw';
  today: string;             // YYYY-MM-DD
  now: string;               // ISO, para createdAt/updatedAt
}
type DrawWarning =
  | { kind: 'noOrganizer'; personId: Id }                       // nadie posible
  | { kind: 'unevenLoad'; min: number; max: number };           // por asignaciones fijas
interface DrawResult {
  writes: Celebration[];                 // solo las creadas o cambiadas
  all: Celebration[];                    // estado final del equipo/año (para la vista previa)
  loads: Record<Id, number>;             // carga final por organizador posible
  warnings: DrawWarning[];
}
```

**Reglas (§6 del spec):**
- Se crean celebraciones solo para personas `isCelebrated` cuya `celebrationDate` del año sea **>= today**.
- Fijas, es decir, no se tocan:
  - las que tienen `assignment: 'manual'`;
  - las de fecha `< today`;
  - en modo `fill`, además, todas las que ya tienen organizador.
- En modo `redraw`, las futuras con `assignment: 'draw'` pierden el organizador antes de asignar.
- Para asignar, se recorren las celebraciones sin organizador en orden aleatorio (Fisher-Yates con `rng`). Para cada una:
  - candidatos = las personas `canOrganize` del equipo, menos el cumpleañero;
  - se toman los de **menor carga** (contando las fijas) y se elige uno al azar.
- Si quedan celebraciones sin organizador habiendo candidatos, se reintenta con otro orden, hasta 20 veces. Si igual queda alguna, se emite `noOrganizer`.
- Al final, si la carga máxima menos la mínima es mayor que 1, se emite `unevenLoad`.
- Una celebración asignada queda con `assignment: 'draw'` y con `organizerId`, `organizerName` y `organizerEmail` (este último solo si la persona tiene email). La celebración conserva `collection` y `needsReview`.

- [ ] **Step 1: Tests de `eligibility`.** Uno por cada marca: inactivo, excluido de participar, excluido de organizar.
- [ ] **Step 2: Tests de `drawTeam`.** Los helpers `person(...)` y `celebration(...)` se arman en el mismo archivo.
  - `no self-assignment`: con 5 personas y 20 semillas, ninguna celebración tiene `organizerId === personId`.
  - `even load`: con 5 personas y 5 cumpleaños, todas las cargas valen 1. Con 3 organizadores posibles y 5 cumpleaños (2 excluidos de organizar), las cargas son `{2, 2, 1}` en algún orden.
  - `deterministic`: la misma semilla da el mismo `all`.
  - `skips past birthdays`: un cumpleaños anterior a `today` no se crea.
  - `fill keeps assigned`: un organizador previo de tipo draw se mantiene, y `writes` solo trae las nuevas.
  - `redraw keeps manual and past`: las celebraciones manual y pasada quedan iguales, y la futura de tipo draw se reasigna.
  - `two people`: A y B se organizan mutuamente, sin `noOrganizer`.
  - `single organizer`: un equipo de 1 persona que organiza deja su celebración sin `organizerId` y emite `noOrganizer`.
  - `no organizers`: si todos están excluidos de organizar, todas quedan sin organizador, con un aviso por cada una, y no hay excepción.
  - `uneven by manual`: 3 asignaciones manuales a A, con B y C sin ninguna, dan el aviso `unevenLoad`.
  - `keeps collection`: en `redraw`, una celebración con `collection` la conserva.
- [ ] **Step 3:** Ejecutar `npx vitest run src/domain`. Esperado: FAIL.
- [ ] **Step 4:** Implementar `eligibility.ts`, `rng.ts` y `draw.ts`.
- [ ] **Step 5:** Ejecutar `npx vitest run src/domain`. Esperado: PASS.
- [ ] **Step 6:** Commit: `feat: sorteo de organizadores por equipo`.

---

### Task 4: Efectos de editar una persona, colecta y visibilidad

**Files:**
- Create: `src/domain/personEffects.ts`, `src/domain/collection.ts`, `src/domain/visibility.ts`
- Test: los tres `*.test.ts`

**Interfaces:**
- Produces:
```ts
// Qué escribir en celebraciones cuando una persona cambia (§5 copias y §6 "Cambios en personas").
personEffects(prev: Person | null, next: Person, celebrations: Celebration[], today: string, now: string):
  { put: Celebration[]; delete: Id[] }
collectionTotals(c: Collection): { expected: number; collected: number; pending: number; giftCost: number; balance: number }
syncContributors(c: Collection | undefined, people: Person[], birthdayPersonId: Id, defaultAmount: number): Collection
isOwnCelebration(c: Celebration, userEmail: string | null): boolean
```

**`personEffects`:**
- Recorre `celebrations`: todas las celebraciones donde la persona es cumpleañera u organizadora, de cualquier año.
- Si cambian el nombre o el email, actualiza las copias (`personName`/`personEmail` u `organizerName`/`organizerEmail`) en las celebraciones con fecha `>= today`.
- Si la persona deja de ser `isCelebrated` o cambia de equipo, sus celebraciones futuras como cumpleañera:
  - sin `collection`, van a `delete`;
  - con `collection`, quedan con `needsReview: true`.
- Si la persona deja de ser `canOrganize` o cambia de equipo, en las celebraciones futuras que organiza se quitan `organizerId`, `organizerName` y `organizerEmail`, y queda `assignment: 'draw'`.
- Las celebraciones pasadas no se tocan.

**`collectionTotals`:**
- `expected` = Σ (`amount ?? amountPerPerson`) de todos los aportantes.
- `collected` = la misma suma, solo de los que tienen `paid`.
- `pending` = `expected - collected`.
- `giftCost` = `giftCost ?? 0`.
- `balance` = `collected - giftCost`.

**`syncContributors`:** el conjunto de aportantes queda igual a `people.filter(isContributor)` sin el cumpleañero.
- Los que ya estaban conservan `paid` y `amount` (el nombre se actualiza).
- Los que ya no corresponden se quitan.
- Si `c` es `undefined`, crea la colecta con `amountPerPerson: defaultAmount`.

- [ ] **Step 1: Tests.**
  - `personEffects`: renombrar a la persona actualiza `organizerName` en una celebración futura y no toca una pasada; pasarla a inactiva borra su celebración futura sin colecta y marca `needsReview` en la que tiene colecta; excluirla de organizar deja sin organizador la celebración que organizaba.
  - `collectionTotals`: con 3 aportantes a 1000, uno con `amount: 500`, y 2 pagados (uno de ellos el de 500), da `expected` 2500 y `collected` 1500.
  - `syncContributors`: excluye al cumpleañero y a los excluidos de participar, incluye gente de otros equipos y conserva `paid`.
  - `isOwnCelebration`: compara con `normalizeEmail`, y con `userEmail` null o una celebración sin `personEmail` da false.
- [ ] **Step 2:** Ejecutar `npx vitest run src/domain`. Esperado: FAIL.
- [ ] **Step 3:** Implementar los tres archivos.
- [ ] **Step 4:** Ejecutar `npx vitest run src/domain`. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: efectos de editar personas, totales de colecta y visibilidad`.

---

### Task 5: Repositorio (interfaz, memoria y contrato)

**Files:**
- Create: `src/data/repository.ts`, `src/data/memoryRepository.ts`, `src/data/repositoryContract.ts`
- Test: `src/data/memoryRepository.test.ts`

**Interfaces:**
```ts
type WriteOp =
  | { op: 'put'; collection: 'teams'; doc: Team }
  | { op: 'put'; collection: 'people'; doc: Person }
  | { op: 'put'; collection: 'celebrations'; doc: Celebration }
  | { op: 'put'; collection: 'access'; doc: Access }       // id = doc.email
  | { op: 'put'; collection: 'settings'; doc: Settings }   // id = 'general'
  | { op: 'delete'; collection: 'teams' | 'people' | 'celebrations' | 'access'; id: string };

interface BdayRepository {
  getAccess(email: string): Promise<Access | null>;
  listAccess(): Promise<Access[]>;
  getSettings(): Promise<Settings | null>;
  listTeams(): Promise<Team[]>;
  listPeople(): Promise<Person[]>;
  listCelebrations(year: number): Promise<Celebration[]>;
  listOrganizedBy(email: string): Promise<Celebration[]>;   // de cualquier año
  commit(ops: WriteOp[]): Promise<void>;                    // atómico, máximo 500 ops
  updateCollection(celebrationId: Id, collection: Collection, updatedAt: string): Promise<void>; // solo collection + updatedAt
}
```
- `repositoryContract.ts` exporta `runRepositoryContract(make: () => Promise<BdayRepository>)`, como en TravelApp (`/home/user/travelapp/src/data/repositoryContract.ts`).

- [ ] **Step 1: Contrato.**
  - Un `commit` con varios `put` se puede leer de vuelta.
  - `delete` borra.
  - `listCelebrations(2027)` no trae las de 2026.
  - `listOrganizedBy` filtra por `organizerEmail`.
  - `updateCollection` no cambia `organizerId`.
  - `getAccess` de un email inexistente da `null`.
- [ ] **Step 2:** Ejecutar `npx vitest run src/data`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `memoryRepository.ts`.
- [ ] **Step 4:** Ejecutar `npx vitest run src/data`. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: repositorio y contrato`.

---

### Task 6: Firestore: repositorio y reglas

**Files:**
- Create: `src/data/firestoreRepository.ts`, `firestore.rules`, `firebase.json` (copiado de TravelApp, sin los dominios de OSM y Nominatim en la CSP, y con el `frame-src` de BdaySync), `.firebaserc` (`bdaysync-dev` provisional)
- Test: `src/data/firestoreRepository.emulator.test.ts`, `src/data/firestoreRules.emulator.test.ts`

**Interfaces:**
- Consumes: `BdayRepository` y `runRepositoryContract`.
- Produces: `createFirestoreRepository(db: Firestore): BdayRepository`.

**Reglas** (§9 del spec):
- `email()` = `request.auth.token.email.lower()`.
- `isAdmin()` = `get(/access/$(email())).data.role == 'admin'`.
- `isMember()` = `exists(/access/$(email()))`.

| Colección | Lectura | Escritura |
|---|---|---|
| `access/{e}` | `e == email()` o admin | admin |
| `settings/*` | member | admin |
| `teams`, `people` | member | admin |
| `celebrations` | admin, u organizador (`resource.data.organizerEmail == email()`) | admin todo; el organizador solo `update` con `diff(...).affectedKeys().hasOnly(['collection', 'updatedAt'])` |

- [ ] **Step 1: Tests de reglas** con `@firebase/rules-unit-testing`, como en TravelApp.
  - Sin login no se lee nada.
  - Un email sin `access` no lee `people`.
  - Un member lee `people` pero no escribe.
  - El admin escribe en todo.
  - El organizador lee su celebración, no lee la de otro organizador, actualiza `collection` y no puede cambiar `organizerId`.
  - Un login con email `Ana@Empresa.com` y un doc `access/ana@empresa.com` obtiene acceso.
- [ ] **Step 2:** Ejecutar `npm run test:emulator`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `firestore.rules` y `firestoreRepository.ts`.
  - `commit` usa `writeBatch`.
  - `listOrganizedBy` usa `where('organizerEmail', '==', email)`.
  - El repositorio corre `runRepositoryContract` contra el emulador.
- [ ] **Step 4:** Ejecutar `npm run test:emulator`. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: repositorio Firestore y reglas de seguridad`.

---

### Task 7: Sesión y datos (stores)

**Files:**
- Create: `src/store/sessionStore.ts`, `src/store/dataStore.ts`
- Test: `src/store/sessionStore.test.ts`, `src/store/dataStore.test.ts`

**Interfaces:**
- Consumes: `BdayRepository`, `useAuthStore` y el dominio (Tareas 2 a 4).
- Produces:
```ts
useSessionStore: {
  role: 'loading' | 'none' | 'admin' | 'member';
  email: string | null;          // normalizado
  configure(repo: BdayRepository): void;
  resolve(email: string | null): Promise<void>;   // lee access/{email}
}
useDataStore: {
  year: number; teams: Team[]; people: Person[]; celebrations: Celebration[];
  mine: Celebration[]; settings: Settings; access: Access[]; status: 'idle'|'loading'|'ready'|'error';
  configure(repo: BdayRepository, today: () => string): void;
  loadAdmin(year: number): Promise<void>;  loadMine(email: string): Promise<void>;
  saveTeam(t: Team): Promise<void>;  deleteTeam(id: Id): Promise<void>;     // falla si tiene personas
  savePerson(p: Person): Promise<void>;     // persona + access + personEffects en un commit
  deletePerson(id: Id): Promise<void>;      // = savePerson con active=false si tiene historial; si no, borra
  previewDraw(teamId: Id, mode: 'fill'|'redraw', seed?: number): DrawResult;
  confirmDraw(result: DrawResult): Promise<void>;
  assignOrganizer(celebrationId: Id, organizerId: Id | null): Promise<void>;  // assignment 'manual'
  resolveReview(celebrationId: Id, action: 'keep' | 'delete'): Promise<void>;
  saveCollection(celebrationId: Id, c: Collection): Promise<void>;
  saveSettings(s: Settings): Promise<void>;
  setAdmin(email: string, isAdmin: boolean): Promise<void>; // falla si deja 0 admins o es el propio
}
```
- `Settings` por defecto, si no existe: `{ currency: '$', defaultAmountPerPerson: 0 }`.

**Reglas de `savePerson` para `access`:**
- Si la persona está `active` con email, se hace `put access/{email}` con `role: 'member'`, **salvo** que ese email ya sea admin.
- Si se le quitó el email, o lo cambió, o pasó a inactiva, se borra el `access` anterior de tipo member.
- Antes de escribir se normaliza el email.

**`assignOrganizer`:** rechaza a un organizador de otro equipo, o a uno que no pueda organizar, o al propio cumpleañero. Lanza `Error(copy.draw.invalidOrganizer)`.

- [ ] **Step 1: Tests con `memoryRepository`.**
  - `savePerson` con email `' Ana@X.com'` crea `access/ana@x.com` member.
  - Desactivarla borra ese `access`.
  - Si `ana@x.com` era admin, `savePerson` no lo degrada.
  - `assignOrganizer` con alguien de otro equipo falla.
  - `setAdmin` que dejaría 0 admins falla, y `setAdmin(propio, false)` falla.
  - `deleteTeam` con personas falla.
  - `resolve` sin `access` da `role: 'none'`.
- [ ] **Step 2:** Ejecutar `npx vitest run src/store`. Esperado: FAIL.
- [ ] **Step 3:** Implementar los dos stores.
- [ ] **Step 4:** Ejecutar `npx vitest run src/store`. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: stores de sesión y datos`.

---

### Task 8: Shell de la app: rutas, menú y sin acceso

**Files:**
- Create/Modify: `src/app/App.tsx`, `src/app/Layout.tsx`, `src/app/Sidebar.tsx`, `src/app/NoAccess.tsx`, `src/app/screens.ts`, `src/main.tsx`, `src/copy/es.ts`
- Test: `src/app/App.test.tsx`

**Rutas:**

| Ruta | Pantalla | Rol |
|---|---|---|
| `/` | Inicio | admin; un member va a `/mis-cumpleanos` |
| `/personas` | Personas | admin |
| `/equipos` | Equipos | admin |
| `/sorteo` | Sorteo | admin |
| `/ajustes` | Ajustes | admin |
| `/mis-cumpleanos` | Mis cumpleaños | admin y member |
| `/mis-cumpleanos/:celebrationId` | Detalle de la colecta | admin y member |

- Menú del admin: Inicio, Personas, Equipos, Sorteo, Mis cumpleaños, Ajustes.
- Menú del member: Mis cumpleaños.
- Rol `none`: pantalla `NoAccess` con "No tienes acceso. Pide a un administrador que te agregue." y "Cerrar sesión".

- [ ] **Step 1: Tests.**
  - Con `role: 'none'` se ve el texto de NoAccess.
  - Un member no ve "Personas" en el menú y `/personas` lo redirige.
  - Un admin ve las seis entradas.
- [ ] **Step 2:** Ejecutar `npx vitest run src/app`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Las pantallas son lazy, como en `/home/user/travelapp/src/app/screens.ts`. Al hacer login se llama a `sessionStore.resolve(user.email)` y después a `loadAdmin(añoActual)` o `loadMine(email)`.
- [ ] **Step 4:** Ejecutar `npx vitest run src/app`. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: navegación por rol`.

---

### Task 9: Inicio

**Files:**
- Create: `src/screens/Home.tsx`
- Test: `src/screens/Home.test.tsx`

**Contenido:**
- Próximos cumpleaños de los 60 días siguientes. Toma las celebraciones del año en curso y del siguiente, y la tabla muestra fecha, nombre, equipo y organizador o "Sin organizador".
- Avisos:
  - "N cumpleaños sin organizador", con enlace a /sorteo;
  - "N celebraciones para revisar", con botones Mantener / Eliminar (`resolveReview`);
  - "N organizadores sin email no pueden ver sus cumpleaños".

- [ ] **Step 1: Tests.**
  - Muestra un cumpleaños dentro de 10 días y no uno dentro de 90.
  - La fila de la celebración propia del admin dice "Tu cumpleaños — oculto" y no tiene el nombre del organizador en ningún lado del DOM.
  - Muestra el aviso de sin organizador con su cantidad.
- [ ] **Step 2:** Ejecutar `npx vitest run src/screens/Home.test.tsx`. Esperado: FAIL.
- [ ] **Step 3:** Implementar con `isOwnCelebration` para ocultar.
- [ ] **Step 4:** Ejecutar el mismo comando. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: pantalla de inicio`.

---

### Task 10: Equipos y Personas

**Files:**
- Create: `src/screens/Teams.tsx`, `src/screens/People.tsx`, `src/app/drawers/TeamDrawer.tsx`, `src/app/drawers/PersonDrawer.tsx`
- Test: `src/screens/Teams.test.tsx`, `src/screens/People.test.tsx`, `src/app/drawers/PersonDrawer.test.tsx`

**Pantallas:**
- **Equipos:** lista con nombre y cantidad de personas activas, botón "Nuevo equipo" y un drawer para crear o renombrar. "Eliminar" se deshabilita si el equipo tiene personas, con el texto "Mueve o elimina a sus personas primero".
- **Personas:**
  - Búsqueda por nombre, filtro por equipo y "Mostrar inactivas" (apagado por defecto).
  - Tabla: nombre, cumpleaños (`3 dic`), equipo, etiquetas "No participa" / "No organiza" e email.
  - "Nueva persona" abre el drawer.
- **Drawer de persona:**
  - Campos: nombre (obligatorio), día y mes (selectores), equipo (obligatorio), email (opcional, con formato validado), y los toggles "Excluida de participar", "Excluida de organizar" y "Activa".
  - Si hay que crear una persona y no existe ningún equipo, se muestra un estado vacío con un enlace a Equipos.

- [ ] **Step 1: Tests.**
  - El drawer rechaza 31/4 con el error `copy.person.invalidBirthday`.
  - Guardar llama a `savePerson` con el email normalizado.
  - Sin equipos, se ve el estado vacío.
  - El filtro por equipo oculta a las personas de otros equipos.
  - "Eliminar" de un equipo con personas está deshabilitado.
- [ ] **Step 2:** Ejecutar `npx vitest run src/screens src/app/drawers`. Esperado: FAIL.
- [ ] **Step 3:** Implementar con `Drawer`, `Field` y `Toggle` de `src/ui/`.
- [ ] **Step 4:** Ejecutar el mismo comando. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: ABM de equipos y personas`.

---

### Task 11: Sorteo

**Files:**
- Create: `src/screens/Draw.tsx`, `src/app/drawers/DrawPreviewDrawer.tsx`, `src/app/drawers/AssignDrawer.tsx`
- Test: `src/screens/Draw.test.tsx`

**Pantalla:**
- Selector de año (año actual y siguiente).
- Una tarjeta por equipo, con un estado:
  - "Sin sortear": no hay celebraciones;
  - "Completo";
  - "N pendientes": hay celebraciones sin organizador o cumpleaños sin celebración.
- Botones por tarjeta:
  - "Sortear" (modo `fill`), o "Completar" si el equipo ya tiene alguna celebración;
  - "Volver a sortear" (modo `redraw`), con un aviso: "Se reasignarán los cumpleaños futuros sorteados. Las asignaciones manuales se mantienen."
- **Vista previa:**
  - Tabla fecha → cumpleañero → organizador, más la carga por persona y los avisos (`noOrganizer`, `unevenLoad`).
  - Botones "Sortear de nuevo" (nueva semilla), "Confirmar" (`confirmDraw`) y "Cancelar".
- **Listado del año por equipo:**
  - Cada fila tiene un botón "Cambiar" que abre `AssignDrawer`. El selector ofrece solo personas del equipo con `canOrganize`, sin el cumpleañero, y muestra la carga de cada una; también está la opción "Sin organizador".
  - Las asignaciones manuales llevan la etiqueta "Manual".
- **Ocultamiento:** en la vista previa, el listado y el drawer, la celebración propia del admin muestra "Tu cumpleaños — oculto" y no se puede cambiar desde la interfaz.

- [ ] **Step 1: Tests** con semilla fija, inyectada con `previewDraw(teamId, mode, seed)`.
  - "Sortear" muestra la vista previa con un organizador por cumpleaños, y "Confirmar" persiste.
  - El selector de "Cambiar" no lista a gente de otro equipo ni al cumpleañero.
  - La celebración propia del admin no muestra el organizador ni en la vista previa ni en el listado.
  - Se ve el aviso `noOrganizer` para un equipo de 1 persona.
- [ ] **Step 2:** Ejecutar `npx vitest run src/screens/Draw.test.tsx`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Ejecutar el mismo comando. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: pantalla de sorteo y edición manual`.

---

### Task 12: Mis cumpleaños y colecta

**Files:**
- Create: `src/screens/MyBirthdays.tsx`, `src/screens/MyBirthdayDetail.tsx`
- Test: `src/screens/MyBirthdays.test.tsx`, `src/screens/MyBirthdayDetail.test.tsx`

**Pantallas:**
- **Lista:** las celebraciones que organiza el usuario. Primero las próximas, después las pasadas en una sección plegada. Cada una muestra fecha, nombre y un estado: "Sin colecta" o "Recaudado X de Y".
- **Detalle:**
  - Regalo: descripción, costo y notas. Monto por persona.
  - Botón "Armar lista de aportantes" si todavía no hay colecta, o "Actualizar lista" si ya hay. Ambos usan `syncContributors` con `people` y `settings.defaultAmountPerPerson`.
  - Tabla de aportantes con un check "Pagó" y un monto opcional distinto, con búsqueda.
  - Totales: esperado, recaudado, pendiente, costo del regalo y diferencia (`collectionTotals`), en la moneda de `settings.currency`.
  - Se guarda con `saveCollection`.
- Un member necesita `people` y `settings` para la colecta: `loadMine` los carga, porque las reglas se lo permiten.
- Si el usuario es el cumpleañero de una celebración (no debería pasar), no se muestra.

- [ ] **Step 1: Tests.**
  - "Armar lista" incluye a gente de otros equipos y excluye al cumpleañero y a los excluidos de participar.
  - Marcar "Pagó" actualiza "Recaudado".
  - Un monto distinto cambia "Esperado".
  - La lista no muestra celebraciones de otros organizadores.
- [ ] **Step 2:** Ejecutar `npx vitest run src/screens/MyBirthday*`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Ejecutar el mismo comando. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: mis cumpleaños y colecta`.

---

### Task 13: Ajustes

**Files:**
- Create: `src/screens/Settings.tsx`
- Test: `src/screens/Settings.test.tsx`

**Contenido:**
- Administradores: lista de emails, campo "Agregar administrador" y "Quitar". Quitar se deshabilita para el propio usuario y cuando queda uno solo.
- Moneda: texto, `'$'` por defecto.
- Monto sugerido por persona: número >= 0.

- [ ] **Step 1: Tests.**
  - Agregar `' Juan@X.com '` lo guarda como `juan@x.com`.
  - El botón "Quitar" del propio email está deshabilitado.
  - Con un solo admin, "Quitar" está deshabilitado.
  - Guardar la moneda llama a `saveSettings`.
- [ ] **Step 2:** Ejecutar `npx vitest run src/screens/Settings.test.tsx`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Ejecutar el mismo comando. Esperado: PASS.
- [ ] **Step 5:** Commit: `feat: ajustes y administradores`.

---

### Task 14: Proyecto Firebase, deploy y README

> **Bloqueado por el usuario:** hace falta que cree el proyecto de Firebase y pase su configuración web. Hasta que lo haga, se puede hacer todo lo demás de esta tarea con el id provisional.

**Files:**
- Modify: `src/firebase/config.ts`, `.firebaserc`, `firebase.json` (el `frame-src` de la CSP con el `authDomain` real)
- Create: `.github/workflows/firebase-hosting.yml` (copiado de TravelApp con `projectId` de BdaySync), `README.md`

**Contenido del README:**
- Qué es la app.
- Desarrollo: `npm run dev`, `npm run check` y `npm run test:emulator`.
- Puesta en marcha:
  1. Crear un proyecto de Firebase.
  2. Activar Google en Authentication.
  3. Crear la base de Firestore.
  4. Agregar el dominio de Hosting a los dominios autorizados.
  5. Crear el documento `access/<tu-email-en-minúsculas>` con `{ email, role: 'admin' }` desde la consola.
  6. Cargar el secret `FIREBASE_SERVICE_ACCOUNT` en GitHub.
  7. Desplegar las reglas con `npx firebase deploy --only firestore:rules`.

- [ ] **Step 1:** Escribir el workflow y el README.
- [ ] **Step 2:** Con los datos reales del usuario, actualizar `config.ts`, `.firebaserc` y `firebase.json`.
- [ ] **Step 3:** Ejecutar `npm run check && npm run test:emulator && npm run build`. Esperado: todo en verde.
- [ ] **Step 4:** Ejecutar `npm run dev` y probar a mano con el usuario admin: crear un equipo, 4 personas, sortear, cambiar una asignación, entrar como organizador y marcar un pago.
- [ ] **Step 5:** Commit: `chore: configuración de Firebase, deploy y README`.
