# BdaySync: ingreso con link por email y pruebas de roles

**Intención.** Hay personas sin cuenta de Google (Outlook del trabajo o un mail personal). Tienen que poder entrar sin crear contraseñas. Además, queremos dejar verificado qué ve cada rol.

## Enfoques considerados
- **Link por email (Firebase "Email link")**: elegido. Funciona con cualquier email, no hay contraseñas, y la identidad sigue siendo el email, así que los roles y las reglas no cambian.
- Email y contraseña: suma contraseñas para recordar y un flujo de recuperación.
- Cuenta Microsoft: requiere registrar la app en Azure, y el usuario no tiene acceso a eso.
- Invitado anónimo: no tiene email, así que no se puede vincular con Personas.

## Flujo
1. En el ingreso hay dos opciones: "Ingresar con Google", o el campo "Tu email" con el botón "Enviarme el link".
2. Firebase manda un mail con un link a `https://bdaysynch.web.app/`. La app guarda en el dispositivo el email al que se pidió (`localStorage`, con try/catch).
3. Al abrir el link, la app lo detecta. Si tiene el email guardado, completa el ingreso. Si no (por ejemplo, se abrió en otro dispositivo), pide confirmar el email. Después limpia la URL.
4. El rol sale de `access/{email}`, igual que con Google: admin, member (persona cargada con email) o sin acceso.
5. Si el link venció o ya se usó, aparece el aviso "El link venció o ya se usó. Pide uno nuevo."
6. Después de enviar el link se muestra: "Te enviamos un link a X… si no llega en un par de minutos, revisa Correo no deseado."

## Roles a verificar con tests y capturas
- **Admin:** ve las 6 secciones y todos los cumpleaños, menos lo de su propio regalo.
- **Organizador:** solo ve "Mis cumpleaños", con los que organiza. Si entra directo a /personas, /equipos, /sorteo o /ajustes, vuelve a "Mis cumpleaños". No ve los cumpleaños que organizan otros.
- **Organizador sin asignaciones:** ve la lista vacía, con un mensaje claro.
- **Sin acceso:** ve el aviso de acceso y el botón para cerrar sesión, sin menú.

## Configuración manual (la hace el usuario)
Firebase Console → Authentication → Sign-in method → Email/Password → activar "Email link (passwordless sign-in)".

## No incluye
- Personalizar el remitente o la plantilla del mail. Se puede hacer después desde Firebase → Templates.
- Contraseñas, cuentas Microsoft o invitados.
