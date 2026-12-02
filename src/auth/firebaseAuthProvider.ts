import {
  GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type Auth, type User,
} from 'firebase/auth';
import type { AppUser, AuthProvider } from './authProvider';

function toAppUser(user: User): AppUser | null {
  if (user.email === null) return null;
  return { email: user.email, displayName: user.displayName, photoURL: user.photoURL };
}

export function createFirebaseAuthProvider(auth: Auth): AuthProvider {
  return {
    onUserChange(callback) {
      return onAuthStateChanged(auth, (user) => callback(user === null ? null : toAppUser(user)));
    },
    async signInWithGoogle() {
      await signInWithPopup(auth, new GoogleAuthProvider());
    },
    async signOut() {
      await firebaseSignOut(auth);
    },
  };
}
