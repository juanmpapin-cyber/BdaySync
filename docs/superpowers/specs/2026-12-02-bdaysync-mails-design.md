# BdaySync: mails a organizadores

**Intención.** Que cada organizador se entere de qué cumpleaños le tocan y reciba recordatorios, sin pagar nada y sin que el admin tenga que avisar a mano.

## Decisiones (aprobadas)
- Los mails van **solo a organizadores**. Más adelante se puede sumar a quienes aportan.
- **Gratis:** una tarea programada en GitHub Actions y envío con Brevo (plan gratis). Firebase sigue en Spark.
- **Asignación:** el botón "Enviar emails (N)" de cada equipo en Sorteo deja un pedido en `mailRequests/{year}_{teamId}`. La tarea lo procesa en menos de una hora.
  - Manda un mail por organizador con toda su lista.
  - Solo reciben quienes tienen algún cumpleaños sin avisar: es nuevo, o cambió el organizador (`notifiedTo` distinto de `organizerEmail`).
  - Al que deja de organizar no se le avisa.
- **Recordatorios:** a 20 y a 7 días, uno de cada tipo por organizador (`reminders.d20` y `reminders.d7` guardan a qué email se mandó).
  - Solo salen si ya se mandó la asignación.
  - Si se pasó la ventana del de 20 días, va el de 7.
  - El de 7 días dice cuánto falta juntar.
- **Horario:** "hoy" se calcula en America/Argentina/Buenos_Aires. La tarea corre cada hora de 7 a 21.
- **Seguridad:** las claves de Brevo y de la cuenta de servicio viven solo en GitHub Secrets. La app nunca manda mails.
  - Las reglas solo dejan a un admin crear, leer y borrar `mailRequests`.

## Enfoques descartados
- Firebase Blaze con Cloud Functions: pide cargar una tarjeta.
- Que la app dispare GitHub o Brevo: expondría claves en el navegador.
- Abrir Outlook con `mailto:`: no permite recordatorios automáticos.

## Código
- `src/domain/mail.ts`: a quién avisar y qué recordatorio toca (lógica pura).
- `src/mailer/templates.ts` y `src/mailer/core.ts`: los textos y una pasada de la tarea, testeada con un store falso.
- `mailer/main.ts`: conecta con firebase-admin y Brevo. Si faltan secrets, sale sin error. `DRY_RUN=1` simula.
- `.github/workflows/mailer.yml`: la programación y la ejecución manual con opción de simular.
