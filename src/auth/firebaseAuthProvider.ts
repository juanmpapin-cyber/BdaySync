import {
  GoogleAuthProvider, isSignInWithEmailLink, onAuthStateChanged, sendSignInLinkToEmail, signInWithEmailLink,
  signInWithPopup, signOut as firebaseSignOut, type Auth, type User,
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
    async sendSignInLink(email) {
      // El link vuelve al inicio de la app, que detecta el código y completa el ingreso.
      await sendSignInLinkToEmail(auth, email, { url: `${window.location.origin}/`, handleCodeInApp: true });
    },
    isSignInLink(url) {
      return isSignInWithEmailLink(auth, url);
    },
    async completeSignInLink(email, url) {
      await signInWithEmailLink(auth, email, url);
    },
    async signOut() {
      await firebaseSignOut(auth);
    },
  };
}
