import { lazy } from 'react';
import { reloadOnceOnChunkError } from './chunkReload';

/** Cada pantalla se descarga al entrar a ella; la PWA las guarda todas al instalarse. */
const loaders = {
  home: () => import('../screens/Home').then((m) => ({ default: m.Home })),
  people: () => import('../screens/People').then((m) => ({ default: m.People })),
  teams: () => import('../screens/Teams').then((m) => ({ default: m.Teams })),
  draw: () => import('../screens/Draw').then((m) => ({ default: m.Draw })),
  mine: () => import('../screens/MyBirthdays').then((m) => ({ default: m.MyBirthdays })),
  mineDetail: () => import('../screens/MyBirthdayDetail').then((m) => ({ default: m.MyBirthdayDetail })),
  settings: () => import('../screens/Settings').then((m) => ({ default: m.Settings })),
};

export const Home = lazy(reloadOnceOnChunkError(loaders.home));
export const People = lazy(reloadOnceOnChunkError(loaders.people));
export const Teams = lazy(reloadOnceOnChunkError(loaders.teams));
export const Draw = lazy(reloadOnceOnChunkError(loaders.draw));
export const MyBirthdays = lazy(reloadOnceOnChunkError(loaders.mine));
export const MyBirthdayDetail = lazy(reloadOnceOnChunkError(loaders.mineDetail));
export const Settings = lazy(reloadOnceOnChunkError(loaders.settings));
