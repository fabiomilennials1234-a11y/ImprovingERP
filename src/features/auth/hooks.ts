import { useEffect } from 'react'
import { supabase } from '@/shared/lib/supabase'
import type { User, UserRole } from '@/shared/types'
import { useAuthStore } from './store'

export function useAuthInit() {
  const { setSession, setUser, setLoading } = useAuthStore()

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setSession(session)

      if (session?.user) {
        const { data } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single()
        setUser(data as User | null)
      }

      setLoading(false)
    }

    void init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)

      if (session?.user) {
        const { data } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single()
        setUser(data as User | null)
      } else {
        setUser(null)
      }

      if (event === 'SIGNED_OUT') {
        useAuthStore.getState().reset()
      }
    })

    return () => subscription.unsubscribe()
  }, [setSession, setUser, setLoading])
}

export function useCurrentUser() {
  return useAuthStore((s) => s.user)
}

export function useSession() {
  return useAuthStore((s) => s.session)
}

export function useIsLoading() {
  return useAuthStore((s) => s.isLoading)
}

export function useHasRole(...roles: UserRole[]) {
  const user = useCurrentUser()
  return user ? roles.includes(user.role) : false
}

export async function signInWithEmail(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signOut() {
  return supabase.auth.signOut()
}
