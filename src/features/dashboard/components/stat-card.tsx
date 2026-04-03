import { cn } from '@/shared/lib/cn'

interface StatCardProps {
  label: string
  value: number
  total: number
  variant?: 'default' | 'success' | 'warning' | 'danger'
}

const variantStyles: Record<
  NonNullable<StatCardProps['variant']>,
  { value: string; indicator: string }
> = {
  default: {
    value: 'text-foreground',
    indicator: 'bg-foreground-subtle',
  },
  success: {
    value: 'text-success',
    indicator: 'bg-success-muted',
  },
  warning: {
    value: 'text-warning',
    indicator: 'bg-warning-muted',
  },
  danger: {
    value: 'text-danger',
    indicator: 'bg-danger-muted',
  },
}

export function StatCard({
  label,
  value,
  total,
  variant = 'default',
}: StatCardProps) {
  const styles = variantStyles[variant]
  const percentage = total > 0 ? Math.round((value / total) * 100) : null

  return (
    <div className="bg-surface-raised border-border-subtle rounded-xl border p-5">
      <div className="flex items-start justify-between">
        <p className="text-foreground-muted text-xs font-medium tracking-wide uppercase">
          {label}
        </p>
        <div
          className={cn('h-2 w-2 rounded-full', styles.indicator)}
          aria-hidden="true"
        />
      </div>

      <p className={cn('mt-3 text-3xl font-semibold tracking-tight', styles.value)}>
        {value.toLocaleString('pt-BR')}
      </p>

      {percentage !== null ? (
        <p className="text-foreground-subtle mt-1.5 text-xs">
          {percentage}% do total
        </p>
      ) : (
        <p className="text-foreground-subtle mt-1.5 text-xs">&nbsp;</p>
      )}
    </div>
  )
}
