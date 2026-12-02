export interface AppUser {
  email: string;
  displayName: string | null;
  photoURL: string | null;
}

/**
 * Envuelve Firebase Auth para que authStore sea testeable sin popups reales
 * de Google — mismo rol que TripRepository cumple para el store de datos.
 */
export interface AuthProvider {
  /** Se llama enseguida con el usuario actual (o null) y de nuevo en cada cambio. Devuelve una función para dejar de escuchar. */
  onUserChange(callback: (user: AppUser | null) => void): () => void;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
}
