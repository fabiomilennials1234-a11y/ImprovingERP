import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { LogIn, AlertCircle } from 'lucide-react'
import { isSupabaseConfigured } from '@/shared/lib/supabase'
import type { User } from '@/shared/types'
import { useAuthStore } from './store'
import { useCurrentUser } from './hooks'

export function LoginPage() {
  const navigate = useNavigate()
  const user = useCurrentUser()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) void navigate({ to: '/' })
  }, [user, navigate])

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const url = import.meta.env.VITE_SUPABASE_URL
      const apikey = import.meta.env.VITE_SUPABASE_ANON_KEY

      // 1. Sign in directly via REST to get access token
      const authRes = await fetch(
        `${url}/auth/v1/token?grant_type=password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey,
          },
          body: JSON.stringify({ email, password }),
        },
      )

      const authData = (await authRes.json()) as {
        access_token?: string
        user?: { id: string }
        error_description?: string
      }

      if (!authRes.ok || !authData.access_token) {
        setError(authData.error_description ?? 'Erro ao fazer login')
        setLoading(false)
        return
      }

      // 2. Fetch profile using the new token
      const profileRes = await fetch(
        `${url}/rest/v1/users?select=*&id=eq.${authData.user?.id}`,
        {
          headers: {
            apikey,
            Authorization: `Bearer ${authData.access_token}`,
          },
        },
      )

      const profiles = (await profileRes.json()) as User[]
      const profile = profiles[0]

      if (!profile) {
        setError('Perfil de usuário não encontrado.')
        setLoading(false)
        return
      }

      // 3. Set Supabase client session (so onAuthStateChange picks it up)
      const { supabase } = await import('@/shared/lib/supabase')
      const tokenData = authData as Record<string, string>
      await supabase.auth.setSession({
        access_token: tokenData.access_token ?? '',
        refresh_token: tokenData.refresh_token ?? '',
      })

      // 4. Set store and navigate
      const store = useAuthStore.getState()
      store.setUser(profile)
      store.setLoading(false)

      void navigate({ to: '/' })
    } catch {
      setError('Erro de conexão. Tente novamente.')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">
            Improving
          </h1>
          <p className="text-foreground-muted mt-2 text-sm">
            Content Production ERP
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="bg-warning-muted mb-6 flex items-start gap-3 rounded-lg px-4 py-3">
            <AlertCircle size={18} className="text-warning mt-0.5 shrink-0" />
            <div className="text-sm">
              <p className="text-warning font-medium">
                Supabase não configurado
              </p>
              <p className="text-foreground-muted mt-1">
                Copie{' '}
                <code className="bg-surface rounded px-1 py-0.5 font-mono text-xs">
                  .env.example
                </code>{' '}
                para{' '}
                <code className="bg-surface rounded px-1 py-0.5 font-mono text-xs">
                  .env
                </code>{' '}
                e preencha com as credenciais do seu projeto Supabase.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-danger-muted text-danger rounded-md px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="text-foreground-muted mb-1.5 block text-sm font-medium"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value) }}
              className="bg-surface border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="text-foreground-muted mb-1.5 block text-sm font-medium"
            >
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => { setPassword(e.target.value) }}
              className="bg-surface border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-accent hover:bg-accent-hover flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-black transition disabled:opacity-50"
          >
            <LogIn size={16} />
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
