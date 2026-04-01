import { Outlet } from '@tanstack/react-router'

export function AuthLayout() {
  return (
    <div className="bg-background min-h-screen">
      <Outlet />
    </div>
  )
}
