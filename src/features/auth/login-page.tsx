import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { LogIn, AlertCircle } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '@/shared/lib/supabase'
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
      // Clear any stale session that might block the SDK
      await supabase.auth.signOut().catch(() => {})

      const result = await supabase.auth.signInWithPassword({ email, password })

      if (result.error) {
        setError(result.error.message)
        return
      }
    } catch {
      setError('Erro de conexao. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center">
          <img src="/logo-white.png" alt="Improving" className="h-7 opacity-90" />
          <p className="text-foreground-muted mt-3 text-sm">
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
            className="bg-accent hover:bg-accent-hover flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
          >
            <LogIn size={16} />
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
