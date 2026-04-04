import { useEffect } from 'react'
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { RouterProvider } from '@tanstack/react-router'
import { Toaster } from 'sonner'
import { supabase } from '@/shared/lib/supabase'
import { useAuthInit } from '@/features/auth/hooks'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: (failureCount, error) => {
        if (error instanceof Error && error.message.includes('JWT')) return false
        if (error instanceof Error && error.message.includes('not authenticated'))
          return false
        return failureCount < 1
      },
      refetchOnWindowFocus: true,
    },
  },
})

export function Providers() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthInitializer />
      <AuthCacheManager />
      <RouterProvider router={router} />
      <Toaster
        position="bottom-right"
        theme="dark"
        toastOptions={{
          style: {
            background: 'var(--color-surface-raised)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-foreground)',
          },
        }}
      />
      <ReactQueryDevtools buttonPosition="bottom-left" />
    </QueryClientProvider>
  )
}

function AuthInitializer() {
  useAuthInit()
  return null
}

function AuthCacheManager() {
  const qc = useQueryClient()

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === 'SIGNED_OUT') {
          qc.clear()
        }
      },
    )
    return () => {
      subscription.unsubscribe()
    }
  }, [qc])

  return null
}
