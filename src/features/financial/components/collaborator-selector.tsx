import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/shared/lib/cn'
import { useCollaborators } from '../hooks'

interface CollaboratorSelectorProps {
  value: string | null
  onChange: (userId: string | null) => void
}

export function CollaboratorSelector({ value, onChange }: CollaboratorSelectorProps) {
  const { data: collaborators, isLoading } = useCollaborators()

  const handleChange = (selected: string) => {
    onChange(selected === '__none__' ? null : selected)
  }

  return (
    <Select.Root value={value ?? '__none__'} onValueChange={handleChange}>
      <Select.Trigger
        className={cn(
          'bg-background border-border text-foreground inline-flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-sm',
          'outline-none transition',
          'focus-visible:ring-accent focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-black',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
        disabled={isLoading}
        aria-label="Selecionar colaborador"
      >
        <Select.Value placeholder="Selecionar colaborador" />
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
            <SelectItem value="__none__">Selecionar colaborador</SelectItem>

            {collaborators?.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.full_name}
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
