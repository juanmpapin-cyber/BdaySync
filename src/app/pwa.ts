// Único punto que importa el módulo virtual del plugin de PWA: así los tests
// lo pueden simular sin depender del plugin.
export { useRegisterSW } from 'virtual:pwa-register/react';
