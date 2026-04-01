'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/layout/Header'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Loader2, Target, CheckCircle2, AlertTriangle, Clock, Trash2, PlusCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Goal {
  id: string
  title: string
  description?: string
  targetAmount: number
  currentAmount: number
  targetDate?: string
  isCompleted: boolean
  progress: number
  remaining: number
  status: string
}

const STATUS_CONFIG = {
  completed: { color: 'text-green-400', icon: CheckCircle2, label: 'Concluída' },
  on_track: { color: 'text-blue-400', icon: Clock, label: 'No prazo' },
  at_risk: { color: 'text-amber-400', icon: AlertTriangle, label: 'Em risco' },
  behind: { color: 'text-red-400', icon: AlertTriangle, label: 'Atrasada' },
}

function GoalCard({ goal, onDelete, onContribute }: {
  goal: Goal
  onDelete: (id: string) => void
  onContribute: (id: string) => void
}) {
  const cfg = STATUS_CONFIG[goal.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.on_track
  const Icon = cfg.icon

  return (
    <div className="gradient-card rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold truncate">{goal.title}</h3>
          {goal.description && <p className="text-slate-400 text-xs mt-1">{goal.description}</p>}
        </div>
        <div className={cn('flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-800', cfg.color)}>
          <Icon className="w-3.5 h-3.5" />
          {cfg.label}
        </div>
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex justify-between text-xs text-slate-400 mb-2">
          <span>{formatCurrency(Number(goal.currentAmount))}</span>
          <span>{goal.progress.toFixed(0)}%</span>
          <span>{formatCurrency(Number(goal.targetAmount))}</span>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full transition-all',
              goal.isCompleted ? 'bg-green-500' : 'bg-primary-500',
            )}
            style={{ width: `${Math.min(goal.progress, 100)}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          {goal.targetDate && (
            <p className="text-xs text-slate-500">Meta: {formatDate(goal.targetDate)}</p>
          )}
          {!goal.isCompleted && (
            <p className="text-xs text-slate-400">
              Faltam {formatCurrency(goal.remaining)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!goal.isCompleted && (
            <button
              onClick={() => onContribute(goal.id)}
              className="flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Contribuir
            </button>
          )}
          <button
            onClick={() => onDelete(goal.id)}
            className="text-slate-500 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

function AddGoalModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    targetAmount: '',
    currentAmount: '0',
    targetDate: '',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/api/goals', {
        title: form.title,
        description: form.description || undefined,
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount),
        targetDate: form.targetDate ? new Date(form.targetDate).toISOString() : undefined,
      })
      toast.success('Meta criada!')
      onSuccess()
      onClose()
    } catch {
      toast.error('Erro ao criar meta')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-md gradient-card rounded-2xl p-6">
        <h2 className="text-white font-semibold text-lg mb-5">Nova meta</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Título *</label>
            <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
              placeholder="Ex: Reserva de emergência" />
          </div>
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Valor meta (R$) *</label>
            <input required type="number" step="0.01" min="0" value={form.targetAmount}
              onChange={(e) => setForm((f) => ({ ...f, targetAmount: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
              placeholder="10000" />
          </div>
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Valor atual (R$)</label>
            <input type="number" step="0.01" min="0" value={form.currentAmount}
              onChange={(e) => setForm((f) => ({ ...f, currentAmount: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500" />
          </div>
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Data alvo</label>
            <input type="date" value={form.targetDate}
              onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500" />
          </div>
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Descrição</label>
            <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2} placeholder="Opcional"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500 resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white font-medium transition-colors">
              {saving ? 'Salvando...' : 'Criar meta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ContributeModal({ goalId, onClose, onSuccess }: { goalId: string; onClose: () => void; onSuccess: () => void }) {
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.patch(`/api/goals/${goalId}/contribute`, { amount: Number(amount) })
      toast.success('Contribuição adicionada!')
      onSuccess()
      onClose()
    } catch {
      toast.error('Erro')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-sm gradient-card rounded-2xl p-6">
        <h2 className="text-white font-semibold text-lg mb-5">Adicionar contribuição</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Valor (R$)</label>
            <input type="number" step="0.01" min="0" required value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
              placeholder="100" />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white font-medium transition-colors">
              {saving ? '...' : 'Adicionar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function MetasPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [contributeId, setContributeId] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await api.get('/api/goals')
      setGoals(res.data.goals)
    } catch {
      toast.error('Erro ao carregar metas')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function handleDelete(id: string) {
    try {
      await api.delete(`/api/goals/${id}`)
      toast.success('Meta removida')
      load()
    } catch {
      toast.error('Erro')
    }
  }

  return (
    <div className="flex flex-col">
      <Header title="Metas" subtitle="Acompanhe seus objetivos financeiros" />
      <div className="p-4 md:p-6">
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova meta
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
          </div>
        ) : goals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onDelete={handleDelete}
                onContribute={(id) => setContributeId(id)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <Target className="w-12 h-12 text-slate-700" />
            <p className="text-slate-400">Nenhuma meta criada</p>
            <p className="text-slate-500 text-sm">Crie metas financeiras e acompanhe seu progresso</p>
            <button onClick={() => setShowAdd(true)} className="text-primary-400 text-sm hover:underline mt-1">
              Criar primeira meta
            </button>
          </div>
        )}
      </div>

      {showAdd && <AddGoalModal onClose={() => setShowAdd(false)} onSuccess={load} />}
      {contributeId && (
        <ContributeModal
          goalId={contributeId}
          onClose={() => setContributeId(null)}
          onSuccess={load}
        />
      )}
    </div>
  )
}
