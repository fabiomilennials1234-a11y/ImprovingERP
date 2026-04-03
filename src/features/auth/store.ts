import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import type { User } from '@/shared/types'

interface AuthState {
  session: Session | null
  user: User | null
  isLoading: boolean
  setSession: (session: Session | null) => void
  setUser: (user: User | null) => void
  setLoading: (loading: boolean) => void
  reset: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  isLoading: true,
  setSession: (session) => { set({ session }) },
  setUser: (user) => { set({ user }) },
  setLoading: (isLoading) => { set({ isLoading }) },
  reset: () => { set({ session: null, user: null, isLoading: false }) },
}))
