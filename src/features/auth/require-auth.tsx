import { Navigate } from '@tanstack/react-router'
import type { UserRole } from '@/shared/types'
import { useCurrentUser, useIsLoading } from './hooks'

interface RequireAuthProps {
  children: React.ReactNode
  roles?: UserRole[]
}

export function RequireAuth({ children, roles }: RequireAuthProps) {
  const user = useCurrentUser()
  const isLoading = useIsLoading()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="bg-accent h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2">
        <p className="text-foreground-muted text-sm">
          Você não tem permissão para acessar esta página.
        </p>
        <Navigate to="/" />
      </div>
    )
  }

  return <>{children}</>
}
