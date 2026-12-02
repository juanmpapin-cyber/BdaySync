import { create } from 'zustand';

interface UiState {
  /** Aviso efímero que sobrevive a cambios de pantalla (lo muestra `Toast`). */
  toast: string | null;
  showToast(message: string): void;
  dismissToast(): void;
}

export const useUiStore = create<UiState>((set) => ({
  toast: null,
  showToast(toast) {
    set({ toast });
  },
  dismissToast() {
    set({ toast: null });
  },
}));
