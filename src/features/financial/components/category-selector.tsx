import { useState } from 'react'
import * as Select from '@radix-ui/react-select'
import { ChevronDown, Check, Plus, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/shared/lib/cn'
import { useCategories, useCreateCategory } from '../hooks'

interface CategorySelectorProps {
  value: string | null
  onChange: (value: string | null) => void
}

export function CategorySelector({ value, onChange }: CategorySelectorProps) {
  const { data: categories, isLoading } = useCategories()
  const createCategory = useCreateCategory()
  const [showNewInput, setShowNewInput] = useState(false)
  const [newName, setNewName] = useState('')

  function handleCreateCategory() {
    const trimmed = newName.trim()
    if (!trimmed) return

    createCategory.mutate(trimmed, {
      onSuccess: (created) => {
        onChange(created.id)
        setNewName('')
        setShowNewInput(false)
        toast.success('Categoria criada')
      },
      onError: () => {
        toast.error('Erro ao criar categoria')
      },
    })
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleCreateCategory()
    }
    if (e.key === 'Escape') {
      setShowNewInput(false)
      setNewName('')
    }
  }

  if (showNewInput) {
    return (
      <div className="flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => { setNewName(e.target.value) }}
          onKeyDown={handleKeyDown}
          placeholder="Nome da categoria"
          autoFocus
          className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
        />
        <button
          type="button"
          disabled={!newName.trim() || createCategory.isPending}
          onClick={handleCreateCategory}
          className="bg-accent hover:bg-accent-hover shrink-0 rounded-lg px-3 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
        >
          {createCategory.isPending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Check size={14} />
          )}
        </button>
        <button
          type="button"
          onClick={() => { setShowNewInput(false); setNewName('') }}
          className="text-foreground-muted hover:text-foreground shrink-0 rounded-lg px-2 py-2.5 text-sm transition"
        >
          Cancelar
        </button>
      </div>
    )
  }

  const selectedCategory = categories?.find((c) => c.id === value)

  return (
    <Select.Root
      value={value ?? undefined}
      onValueChange={(v) => {
        if (v === '__new__') {
          setShowNewInput(true)
        } else {
          onChange(v)
        }
      }}
    >
      <Select.Trigger className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2">
        <Select.Value placeholder="Selecionar categoria">
          {selectedCategory?.name ?? 'Selecionar categoria'}
        </Select.Value>
        <Select.Icon>
          <ChevronDown size={14} className="text-foreground-muted" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          className="bg-surface border-border z-50 overflow-hidden rounded-xl border shadow-lg"
          position="popper"
          sideOffset={4}
        >
          <Select.Viewport className="p-1">
            {isLoading && (
              <div className="flex items-center justify-center py-3">
                <Loader2 size={14} className="text-foreground-subtle animate-spin" />
              </div>
            )}

            {categories?.map((cat) => (
              <Select.Item
                key={cat.id}
                value={cat.id}
                className={cn(
                  'relative flex cursor-pointer items-center rounded-lg px-3 py-2 text-sm outline-none transition',
                  'text-foreground data-[highlighted]:bg-surface-raised',
                )}
              >
                <Select.ItemText>{cat.name}</Select.ItemText>
                <Select.ItemIndicator className="ml-auto">
                  <Check size={14} className="text-accent" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}

            <Select.Separator className="bg-border my-1 h-px" />

            <Select.Item
              value="__new__"
              className="text-accent data-[highlighted]:bg-surface-raised flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium outline-none transition"
            >
              <Plus size={14} />
              <Select.ItemText>Nova categoria</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
