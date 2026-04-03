import * as Select from '@radix-ui/react-select'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/shared/lib/cn'
import { supabase } from '@/shared/lib/supabase'

interface FilmmakerFilterProps {
  value: string | null
  onChange: (filmmakerIdOrNull: string | null) => void
}

const FILMMAKERS_KEY = ['filmmakers'] as const

function useFilmmakers() {
  return useQuery({
    queryKey: [...FILMMAKERS_KEY],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name')
        .eq('role', 'filmmaker')
        .eq('is_active', true)
        .order('full_name')

      if (error) throw error
      return data as { id: string; full_name: string }[]
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function FilmmakerFilter({ value, onChange }: FilmmakerFilterProps) {
  const { data: filmmakers, isLoading } = useFilmmakers()

  const handleChange = (selected: string) => {
    onChange(selected === 'all' ? null : selected)
  }

  return (
    <Select.Root value={value ?? 'all'} onValueChange={handleChange}>
      <Select.Trigger
        className={cn(
          'bg-surface-raised border-border text-foreground inline-flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm',
          'outline-none transition',
          'focus-visible:ring-accent focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-black',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'min-w-[180px]',
        )}
        disabled={isLoading}
        aria-label="Filtrar por filmmaker"
      >
        <Select.Value placeholder="Filmmaker" />
        <Select.Icon>
          <ChevronDown size={14} className="text-foreground-muted" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          className={cn(
            'bg-surface-raised border-border z-50 overflow-hidden rounded-lg border shadow-lg',
            'animate-in fade-in-0 zoom-in-95',
          )}
          position="popper"
          sideOffset={4}
        >
          <Select.Viewport className="p-1">
            <SelectItem value="all">Todos</SelectItem>

            {filmmakers?.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.full_name}
              </SelectItem>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

function SelectItem({
  children,
  className,
  ...props
}: Select.SelectItemProps & { children: React.ReactNode }) {
  return (
    <Select.Item
      className={cn(
        'text-foreground relative flex cursor-pointer select-none items-center rounded-md px-3 py-2 pl-8 text-sm outline-none',
        'data-[highlighted]:bg-accent-muted',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2 flex h-4 w-4 items-center justify-center">
        <Select.ItemIndicator>
          <Check size={14} className="text-accent" />
        </Select.ItemIndicator>
      </span>
      <Select.ItemText>{children}</Select.ItemText>
    </Select.Item>
  )
}
