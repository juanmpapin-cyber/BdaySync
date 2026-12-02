import { create } from 'zustand';

interface UiState {
  /** Aviso efímero que sobrevive a cambios de pantalla (lo muestra `Toast`). */
  toast: string | null;
  showToast(message: string): void;
  dismissToast(): void;
  /** Cuenta los festejos: cada aumento tira una ronda de confeti (lo muestra `Confetti`). */
  confetti: number;
  celebrate(): void;
}

export const useUiStore = create<UiState>((set) => ({
  toast: null,
  showToast(toast) {
    set({ toast });
  },
  dismissToast() {
    set({ toast: null });
  },
  confetti: 0,
  celebrate() {
    set((s) => ({ confetti: s.confetti + 1 }));
  },
}));
