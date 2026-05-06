import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, TokenBalance } from "@/types";

interface AppState {
  user: User | null;
  tokenBalance: TokenBalance | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setTokenBalance: (balance: TokenBalance | null) => void;
  logout: () => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      tokenBalance: null,
      isAuthenticated: false,

      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setTokenBalance: (tokenBalance) => set({ tokenBalance }),

      logout: () => set({ user: null, tokenBalance: null, isAuthenticated: false }),
    }),
    {
      name: "saas-store",
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);
