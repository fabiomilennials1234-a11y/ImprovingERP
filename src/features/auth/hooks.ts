import { useEffect } from 'react'
import { supabase, isSupabaseConfigured } from '@/shared/lib/supabase'
import type { User, UserRole } from '@/shared/types'
import { useAuthStore } from './store'

async function fetchUserProfile(userId: string): Promise<User | null> {
  const result = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single()

  if (result.error) {
    console.error('Failed to fetch user profile:', result.error.message)
    return null
  }

  return result.data as User
}

export function useAuthInit() {
  const { setSession, setUser, setLoading } = useAuthStore()

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    // Eagerly check for existing session (doesn't depend on onAuthStateChange)
    void supabase.auth.getSession().then(async (result) => {
      const session = result.data.session
      setSession(session)

      if (session?.user) {
        const profile = await fetchUserProfile(session.user.id)
        setUser(profile)
      } else {
        setUser(null)
      }

      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })

    // Listen for future auth changes (sign-in, sign-out, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)

      if (session?.user) {
        const profile = await fetchUserProfile(session.user.id)
        setUser(profile)
      } else {
        setUser(null)
      }

      setLoading(false)

      if (event === 'SIGNED_OUT') {
        useAuthStore.getState().reset()
      }
    })

    return () => {
      subscription.unsubscribe()
    }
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
