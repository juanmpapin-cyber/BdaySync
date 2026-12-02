# BdaySync — Diseño (entrega 1 + base para colectas)

Fecha: 2026-12-02
Estado: aprobado (2026-12-02)

## 1. Qué es y por qué

En la oficina nadie se hace cargo de organizar los regalos de cumpleaños.
BdaySync reparte esa tarea de forma **equitativa y por sorteo** dentro de cada
equipo, y deja a la vista quién organiza cada cumpleaño.

**Éxito:** con todas las personas cargadas, el admin sortea el año, cada
cumpleaños tiene un organizador de su mismo equipo, nadie organiza el suyo, y
la carga queda pareja. Los resultados se pueden corregir a mano.

**También en esta entrega:** el organizador entra con su cuenta de
Google, ve los cumpleaños que le tocan y lleva la colecta: monto por persona,
quién pagó, totales y costo del regalo.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- ABM de equipos (configurables) y de personas (nombre, cumpleaños, equipo,
  email opcional, exclusiones).
- Sorteo anual por equipo, con vista previa antes de confirmar.
- Edición manual de cualquier asignación.
- Vista "Mis cumpleaños" para organizadores, con la colecta (ver §8).

**No-objetivos (por ahora)**
- Recordatorios por mail o notificaciones.
- Que cualquier persona de la oficina entre a ver cuánto debe.
- Cloud Functions / servidor propio.
- Varias oficinas o empresas.
- Identidad visual final (colores, íconos, imágenes): se define en un paso de
  diseño posterior. Esta entrega usa un estilo neutro y limpio.

**Anti-objetivos (sería un fracaso aunque "funcione")**
- Que el cumpleañero pueda ver algo de su propio regalo (organizador, monto,
  regalo).
- Que el sorteo le cargue dos cumpleaños a alguien mientras otro del mismo
  equipo no tiene ninguno.
- Que alguien organice un cumpleaños de otro equipo.

## 3. Decisiones cerradas

| Decisión | Elección |
|---|---|
| Base técnica | La misma que TravelApp: React 19 + Vite + TypeScript, Firebase (Auth Google, Firestore, Hosting), Zustand, Vitest, PWA, deploy con GitHub Actions |
| Enfoque | Todo en el navegador, seguridad con reglas de Firestore (sin Cloud Functions, plan gratuito Spark) |
| Idioma de la app | Español neutro (tú/ustedes implícito; evitar voseo: "Ingresa", "Guarda", no "Ingresá") |
| Quién organiza | Solo alguien del **mismo equipo** que el cumpleañero |
| Quién aporta dinero | **Toda la oficina**, salvo el cumpleañero y los excluidos de participar |
| Frecuencia del sorteo | Una vez por año calendario, por equipo |
| Acceso | Admins (lista de emails) + organizadores (personas con email cargado) |

**Relación con TravelApp:** se usa como referencia de estructura, componentes y
configuración. Se **copia** lo que sirva al repo de BdaySync; el repo de
TravelApp **no se modifica**.

## 4. Conceptos

- **Persona:** alguien de la oficina. Tiene equipo, fecha de cumpleaños (día y
  mes; el año no se pide) y dos marcas:
  - **Excluida de participar:** no se le festeja, no organiza y no aporta.
  - **Excluida de organizar:** se le festeja y aporta, pero nunca organiza.
  - Además, **activa/inactiva**: quien se va de la oficina se marca inactiva
    (no se borra, para conservar el historial).
- **Equipo:** grupo configurable (nombre). Toda persona pertenece a exactamente
  un equipo.
- **Celebración:** un cumpleaños de una persona en un año dado. Tiene un
  organizador (o ninguno, si no se pudo asignar) y, en la etapa 2, la colecta.
- **Sorteo:** asigna organizadores a las celebraciones de un equipo y año.

## 5. Modelo de datos (Firestore)

```ts
type Id = string;            // ulid, como en TravelApp
interface Timestamps { createdAt: string; updatedAt: string } // ISO

// teams/{id}
interface Team extends Timestamps { id: Id; name: string }

// people/{id}
interface Person extends Timestamps {
  id: Id;
  name: string;
  birthday: { month: number; day: number };   // 1-12, 1-31
  teamId: Id;
  email?: string;                // en minúsculas; vincula con el login
  excludedFromParticipating: boolean;
  excludedFromOrganizing: boolean;
  active: boolean;
}

// celebrations/{year}_{personId}   (id determinístico: una por persona y año)
interface Celebration extends Timestamps {
  id: Id;
  year: number;
  date: string;                  // YYYY-MM-DD de ese año (29/2 → 28/2 si no es bisiesto)
  personId: Id;                  // cumpleañero
  personName: string;            // copia, para mostrar sin leer people
  personEmail?: string;          // copia, para que las reglas oculten al cumpleañero
  teamId: Id;
  organizerId?: Id;              // ausente = sin organizador
  organizerName?: string;
  organizerEmail?: string;       // copia, para que las reglas den acceso al organizador
  assignment: 'draw' | 'manual'; // cómo se asignó el organizador actual
  needsReview?: boolean;         // ver §6 "Cambios en personas"
  // Etapa 2 (colecta) — ver §8
  collection?: Collection;
}

// access/{email}
interface Access { email: string; role: 'admin' | 'member'; personId?: Id }

// settings/general
interface Settings { currency: string; defaultAmountPerPerson?: number }
```

**Copias desnormalizadas:** cuando el admin cambia nombre o email de una
persona, la app actualiza también sus celebraciones del año en curso y del
siguiente (como cumpleañero y como organizador) en un mismo batch.

**`access/{email}`:**
- `role: 'admin'`: se gestiona desde Ajustes.
- `role: 'member'`: la app lo crea/borra automáticamente al guardar una
  persona activa con email (y lo borra si se le quita el email o pasa a
  inactiva). Un email que es admin no se pisa con member.
- **Arranque:** el primer admin se crea a mano en la consola de Firebase
  (documento `access/<email>` con `role: 'admin'`). Queda documentado en el
  README.

## 6. El sorteo

Función pura y testeable, con generador aleatorio inyectable (semilla en
tests):

```ts
drawTeam(input: {
  year: number;
  people: Person[];               // del equipo
  existing: Celebration[];        // del equipo y año
  mode: 'fill' | 'redraw';
  today: string;
}, rng: () => number): DrawResult // celebraciones a crear/actualizar + avisos
```

**Quiénes entran:**
- Cumpleaños a festejar = personas activas del equipo, no excluidas de
  participar.
- Organizadores posibles = personas activas del equipo, no excluidas de
  participar ni de organizar.

**Reglas:**
1. Nadie organiza su propio cumpleaños.
2. Reparto parejo: la diferencia de carga entre dos organizadores posibles es
   como máximo 1, contando las asignaciones que ya existen ese año.
   Si las asignaciones que no se tocan (manuales) ya dejan la carga
   despareja, el sorteo minimiza la diferencia y muestra un aviso; no bloquea
   la confirmación. *(Decisión de diseño.)*
3. Entre los de menor carga, se elige al azar.
4. Solo se crean celebraciones para cumpleaños **desde hoy** en adelante
   (en el año elegido). Los cumpleaños ya pasados no se crean ni cuentan para
   la carga. *(Decisión de diseño.)*
5. Si un cumpleaños no tiene a nadie posible (ej.: equipo de una sola persona
   que organiza), queda **sin organizador** y se muestra un aviso.

**Algoritmo sugerido:** recorrer los cumpleaños en orden aleatorio; para cada
uno, tomar los candidatos válidos (no es el cumpleañero) con la menor carga
actual y elegir uno al azar. Si al final algún cumpleaño quedó sin organizador
pese a existir candidatos (caso borde de 2 personas), reintentar con otro orden
(hasta N intentos). Cubrir con tests de propiedades: sin auto-asignación, carga
pareja, determinismo con la misma semilla.

**Modos:**
- **Completar (`fill`):** solo asigna las celebraciones sin organizador (y crea
  las que falten, ej. alguien que entró a mitad de año). No toca lo ya
  asignado.
- **Re-sortear (`redraw`):** borra el organizador de las celebraciones
  **futuras** con `assignment: 'draw'` y vuelve a asignar. No toca las
  manuales ni las pasadas. La colecta (etapa 2) se conserva.

**Flujo en la pantalla Sorteo:** el admin elige año → ve una tarjeta por
equipo con su estado (sin sortear / completo / con pendientes) → "Sortear" →
**vista previa** con la tabla cumpleaños → organizador y la carga por persona →
"Confirmar" (se guarda en un batch) o "Volver a sortear la vista previa".

**Edición manual:** en cualquier celebración, el admin puede cambiar el
organizador (o dejarlo sin organizador). El selector ofrece solo organizadores
posibles **del mismo equipo** y muestra la carga de cada uno. Queda
`assignment: 'manual'`.

**Cambios en personas después del sorteo** (la app no reasigna sola; avisa):
- Persona nueva → su celebración aparece como "sin organizador" hasta
  "Completar".
- Persona que pasa a inactiva, excluida o cambia de equipo → sus celebraciones
  futuras como cumpleañero se borran (si no tienen colecta iniciada; si la
  tienen, se marcan con `needsReview: true`), y donde era organizadora quedan
  "sin organizador". Aviso en Inicio.
- Una celebración en revisión conserva organizador y colecta, y el organizador
  la sigue viendo. El admin la resuelve con "Mantener" (quita la marca) o
  "Eliminar". *(Decisión de diseño.)*

## 7. Pantallas

Navegación como TravelApp (barra lateral en escritorio, inferior en móvil).

**Login / Sin acceso:** botón "Ingresar con Google". Si el email no tiene
documento en `access`, pantalla "No tienes acceso. Pide a un administrador
que te agregue."

**Admin:**
- **Inicio:** próximos cumpleaños (60 días) con organizador; avisos
  (sin organizador, celebraciones para revisar, personas sin email que
  organizan).
- **Personas:** tabla filtrable por equipo y buscable; panel lateral para
  crear/editar; columnas: nombre, cumpleaños, equipo, marcas, email.
- **Equipos:** lista con cantidad de personas; crear, renombrar, borrar (solo
  si no tiene personas).
- **Sorteo:** según §6, más la lista completa del año por equipo con edición
  manual.
- **Ajustes:** admins (agregar/quitar emails; no se puede quitar el último),
  moneda, monto por persona sugerido.

**Organizador (y admin, si organiza alguno):**
- **Mis cumpleaños:** lista de celebraciones que organiza, con fecha y estado
  de la colecta → detalle (etapa 2).

**Regla de la sorpresa en la interfaz:** en ninguna pantalla se muestra el
organizador ni la colecta de la celebración propia del usuario logueado (ni
siquiera a un admin). Al admin se le muestra "Tu cumpleaños — oculto".

## 8. La colecta (entra en esta entrega)

```ts
interface Collection {
  amountPerPerson: number;
  giftCost?: number;
  giftDescription?: string;
  notes?: string;
  contributors: Record<Id, { name: string; paid: boolean; amount?: number }>;
}
```

- **Aportantes** = personas activas de **toda la oficina**, no excluidas de
  participar, salvo el cumpleañero. El organizador los genera con "Armar
  lista de aportantes" (copia de ese momento) y puede volver a sincronizar
  para sumar o quitar gente sin perder los "pagó" ya marcados.
- `amount` permite un monto distinto para una persona (ej. pone menos).
- **Totales:** esperado (Σ montos), recaudado (Σ montos con `paid`),
  pendiente, costo del regalo, diferencia.
- Entra completa en esta entrega: modelo, reglas, tests y la pantalla de
  detalle en "Mis cumpleaños" (datos del regalo, monto, lista de aportantes
  con "pagó", totales). Decidido por el usuario (2026-12-02).

## 9. Seguridad (firestore.rules)

```
isSignedIn  = request.auth != null
email       = request.auth.token.email (en minúsculas)
isAdmin     = get(access/email).data.role == 'admin'
isMember    = exists(access/email)
```

| Colección | Leer | Escribir |
|---|---|---|
| `access` | el propio doc; admin todos | admin |
| `settings` | member | admin |
| `teams`, `people` | member (el organizador necesita la lista para los aportantes) | admin |
| `celebrations` | admin: todas. Organizador: las que organiza (`organizerEmail == email`) | admin: todo. Organizador: solo el campo `collection` de las que organiza |

**Cumpleaños de un admin (decidido por el usuario, opción "a"):** a nivel de
datos el admin lee y escribe todas las celebraciones, incluida la suya, para
que el sorteo y las correcciones funcionen igual en todos los equipos. La
**app** nunca le muestra el organizador ni la colecta de su propia celebración
(ver §7). Un admin podría verlo desde la consola de Firebase; se acepta.
Las consultas de listas no filtran por `personEmail` en Firestore: el
ocultamiento es en la interfaz.

Reglas cubiertas con tests en el emulador, como en TravelApp.

## 10. Calidad y entrega

- Tests unitarios del sorteo (función pura) y de los stores; tests de reglas
  contra el emulador de Firestore.
- `npm run check` (tsc + lint + tests) y CI que despliega a Firebase Hosting en
  cada push a `main`, igual que TravelApp.
- PWA instalable con el mismo esquema que TravelApp.

**Requiere del usuario:** crear un proyecto nuevo de Firebase para BdaySync
(Auth con Google activado y Firestore), pasar su configuración web y cargar el
secret `FIREBASE_SERVICE_ACCOUNT` en el repo de GitHub.

## 11. Lo que queda a criterio de quien construya

- Estructura de carpetas y componentes (seguir TravelApp).
- Textos exactos de la interfaz (en español neutro).
- Orden y agrupación de las tablas, paginación.
- Estilo visual provisorio (neutro, hasta el paso de diseño).
