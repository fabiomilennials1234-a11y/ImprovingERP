import { useState } from 'react'
import { Loader2, Plus, Wallet } from 'lucide-react'
import { toast } from 'sonner'

import { useCurrentUser, useHasRole } from '@/features/auth/hooks'
import { useFinancialRecords, useUpdateRecord } from './hooks'
import { FinancialRecordCard } from './components/financial-record-card'
import { CreateEditRecordDialog } from './components/create-edit-record-dialog'
import { CollaboratorSelector } from './components/collaborator-selector'
import type { FinancialRecord } from '@/shared/types'

export function FinancialPage() {
  const user = useCurrentUser()
  const isAdmin = useHasRole('admin')

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [editingRecord, setEditingRecord] = useState<FinancialRecord | null>(
    null,
  )
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const effectiveUserId = isAdmin ? selectedUserId : (user?.id ?? null)

  const {
    data: records,
    isLoading,
    error,
    refetch,
  } = useFinancialRecords(effectiveUserId)
  const updateRecord = useUpdateRecord()

  function handleMarkPaid(record: FinancialRecord) {
    updateRecord.mutate(
      {
        id: record.id,
        payment_date: new Date().toISOString().split('T')[0],
      },
      {
        onSuccess: () => {
          toast.success('Registro marcado como pago')
        },
        onError: () => {
          toast.error('Erro ao marcar como pago')
        },
      },
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-foreground text-xl font-semibold tracking-tight">
          Financeiro
        </h1>

        {isAdmin && effectiveUserId && (
          <button
            type="button"
            onClick={() => {
              setIsCreateOpen(true)
            }}
            className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition"
          >
            <Plus size={16} />
            Novo Registro
          </button>
        )}
      </div>

      {/* Collaborator selector (admin only) */}
      {isAdmin && (
        <CollaboratorSelector
          value={selectedUserId}
          onChange={setSelectedUserId}
        />
      )}

      {/* Content */}
      {!effectiveUserId ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="bg-surface-raised mb-4 rounded-full p-4">
            <Wallet size={28} className="text-foreground-subtle" />
          </div>
          <p className="text-foreground-muted text-sm font-medium">
            {isAdmin
              ? 'Selecione um colaborador para ver os registros'
              : 'Nenhum usuário identificado'}
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="text-foreground-subtle animate-spin" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 py-20">
          <p className="text-danger text-sm">
            Erro ao carregar registros: {error.message}
          </p>
          <button
            type="button"
            onClick={() => {
              void refetch()
            }}
            className="text-foreground-muted hover:text-foreground text-sm underline transition"
          >
            Tentar novamente
          </button>
        </div>
      ) : records && records.length > 0 ? (
        <div className="space-y-3">
          {records.map((record) => (
            <FinancialRecordCard
              key={record.id}
              record={record}
              isAdmin={isAdmin}
              onEdit={
                isAdmin
                  ? () => {
                      setEditingRecord(record)
                    }
                  : undefined
              }
              onMarkPaid={
                isAdmin && record.payment_date === null
                  ? () => {
                      handleMarkPaid(record)
                    }
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="bg-surface-raised mb-4 rounded-full p-4">
            <Wallet size={28} className="text-foreground-subtle" />
          </div>
          <p className="text-foreground-muted text-sm font-medium">
            Nenhum registro financeiro
          </p>
        </div>
      )}

      {/* Create / Edit dialog (admin only) */}
      {isAdmin && effectiveUserId && (
        <>
          <CreateEditRecordDialog
            userId={effectiveUserId}
            open={isCreateOpen}
            onOpenChange={setIsCreateOpen}
          />
          <CreateEditRecordDialog
            userId={effectiveUserId}
            record={editingRecord}
            open={editingRecord !== null}
            onOpenChange={(open) => {
              if (!open) {
                setEditingRecord(null)
              }
            }}
          />
        </>
      )}
    </div>
  )
}
