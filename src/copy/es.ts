/** Todos los textos de la interfaz, en español neutro (sin voseo). */
export const copy = {
  brand: { name: 'BdaySync', tagline: 'Cumpleaños del equipo' },
  nav: {
    home: 'Inicio',
    people: 'Personas',
    teams: 'Equipos',
    draw: 'Sorteo',
    mine: 'Mis cumpleaños',
    settings: 'Ajustes',
    signOut: 'Cerrar sesión',
    toggleSidebar: 'Abrir o cerrar el menú',
  },
  noAccess: {
    title: 'No tienes acceso',
    body: 'Pide a un administrador que te agregue.',
  },
  home: {
    title: 'Inicio',
    upcoming: 'Próximos cumpleaños (60 días)',
    empty: 'No hay cumpleaños en los próximos 60 días.',
    colDate: 'Fecha',
    colPerson: 'Cumpleañero',
    colTeam: 'Equipo',
    colOrganizer: 'Organiza',
    noOrganizer: 'Sin organizador',
    ownHidden: 'Tu cumpleaños — oculto',
    unassigned: (n: number) => `${n} cumpleaños sin organizador`,
    goToDraw: 'Ir al sorteo',
    needsReview: (n: number) => (n === 1 ? '1 celebración para revisar' : `${n} celebraciones para revisar`),
    reviewHelp: 'La persona cambió de equipo o dejó de participar, pero la colecta ya había empezado.',
    reviewKeep: 'Mantener',
    reviewDelete: 'Eliminar',
    organizersWithoutEmail: (n: number) => (n === 1
      ? '1 organizador sin email no puede ver sus cumpleaños'
      : `${n} organizadores sin email no pueden ver sus cumpleaños`),
  },
  people: { title: 'Personas' },
  mine: { title: 'Mis cumpleaños' },
  login: {
    title: 'Inicia sesión para organizar los cumpleaños',
    body: 'Ingresa con tu cuenta de Google de la oficina.',
    action: 'Ingresar con Google',
    signInError: 'No se pudo iniciar sesión. Intenta de nuevo.',
    signOutError: 'No se pudo cerrar sesión. Intenta de nuevo.',
    loading: 'Cargando…',
  },
  drawer: {
    close: 'Cerrar',
    confirmDelete: 'Confirmar eliminación',
    delete: 'Eliminar',
    cancel: 'Cancelar',
    save: 'Guardar',
  },
  error: {
    title: 'Algo falló en esta pantalla',
    body: 'Tus datos siguen guardados: es un error al mostrar la pantalla. Recarga la página; si vuelve a pasar, copia el detalle de abajo.',
    reload: 'Recargar',
  },
  update: { available: 'Hay una versión nueva', apply: 'Actualizar', later: 'Más tarde' },
  connection: {
    offline: 'Sin conexión · los cambios se guardan y se sincronizan al volver',
    writeRejected: 'No se pudo guardar un cambio en el servidor. Recarga para ver el estado real.',
  },
  teams: {
    title: 'Equipos',
    hasPeople: 'Mueve o elimina a sus personas primero.',
  },
  draw: {
    title: 'Sorteo',
    invalidOrganizer: 'Solo puede organizar alguien del mismo equipo que pueda organizar, y nunca el propio cumpleañero.',
  },
  settings: {
    title: 'Ajustes',
    lastAdmin: 'Tiene que quedar al menos un administrador.',
    cannotRemoveSelf: 'No puedes quitarte a ti mismo como administrador.',
  },
};
