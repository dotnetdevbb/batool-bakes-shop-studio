import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

export type AppAuthState = {
  user: User | null;
  initialized: boolean;
};

export const AppAuthContext = createContext<AppAuthState>({ user: null, initialized: false });

export function useAppAuth() {
  return useContext(AppAuthContext);
}
