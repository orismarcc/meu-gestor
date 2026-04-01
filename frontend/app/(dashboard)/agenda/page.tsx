'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/layout/Header'
import { formatDateTime } from '@/lib/utils'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Loader2, Calendar, CheckCircle2, Clock, Trash2, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Event {
  id: string
  title: string
  description?: string
  location?: string
  type: string
  status: string
  startAt: string
  endAt?: string
  recurrence: string
}

const TYPE_ICONS: Record<string, string> = {
  MEETING: '🤝',
  TASK: '✅',
  REMINDER: '🔔',
  EVENT: '📅',
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  COMPLETED: 'Concluído',
  CANCELLED: 'Cancelado',
}

function AddEventModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    type: 'EVENT',
    startAt: new Date().toISOString().slice(0, 16),
    recurrence: 'NONE',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/api/events', { ...form, startAt: new Date(form.startAt).toISOString() })
      toast.success('Evento criado!')
      onSuccess()
      onClose()
    } catch {
      toast.error('Erro ao salvar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-md gradient-card rounded-2xl p-6">
        <h2 className="text-white font-semibold text-lg mb-5">Novo evento</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Título *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
              placeholder="Título do evento"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {['EVENT', 'TASK', 'MEETING', 'REMINDER'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className={cn(
                  'py-2 px-3 rounded-xl text-xs border transition-colors text-left',
                  form.type === t
                    ? 'bg-primary-600/20 border-primary-500 text-primary-400'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500',
                )}
              >
                {TYPE_ICONS[t]} {t === 'EVENT' ? 'Evento' : t === 'TASK' ? 'Tarefa' : t === 'MEETING' ? 'Reunião' : 'Lembrete'}
              </button>
            ))}
          </div>

          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Data e hora</label>
            <input
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => setForm((f) => ({ ...f, startAt: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
            />
          </div>

          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Local</label>
            <input
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
              placeholder="Opcional"
            />
          </div>

          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Recorrência</label>
            <select
              value={form.recurrence}
              onChange={(e) => setForm((f) => ({ ...f, recurrence: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
            >
              <option value="NONE">Nenhuma</option>
              <option value="DAILY">Diária</option>
              <option value="WEEKLY">Semanal</option>
              <option value="MONTHLY">Mensal</option>
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Descrição</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500 resize-none"
              placeholder="Opcional"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white font-medium transition-colors">
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function AgendaPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [statusFilter, setStatusFilter] = useState('PENDING')

  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.set('status', statusFilter)
      const res = await api.get(`/api/events?${params}`)
      setEvents(res.data.events)
    } catch {
      toast.error('Erro ao carregar eventos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [statusFilter])

  async function handleComplete(id: string) {
    try {
      await api.patch(`/api/events/${id}/complete`)
      toast.success('Concluído!')
      load()
    } catch {
      toast.error('Erro')
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/api/events/${id}`)
      toast.success('Removido!')
      load()
    } catch {
      toast.error('Erro')
    }
  }

  return (
    <div className="flex flex-col">
      <Header title="Agenda" subtitle="Seus compromissos e tarefas" />
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center gap-3 justify-between">
          <div className="flex gap-2">
            {(['PENDING', 'COMPLETED', ''] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'px-3 py-2 rounded-xl text-sm border transition-colors',
                  statusFilter === s
                    ? 'bg-primary-600/20 border-primary-500 text-primary-400'
                    : 'border-surface-border text-slate-400 hover:border-slate-600',
                )}
              >
                {s === '' ? 'Todos' : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Novo
          </button>
        </div>

        <div className="gradient-card rounded-2xl overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-7 h-7 text-primary-500 animate-spin" />
            </div>
          ) : events.length > 0 ? (
            <div className="divide-y divide-surface-border">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-start gap-4 p-4 hover:bg-slate-800/30 transition-colors group">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-lg flex-shrink-0">
                    {TYPE_ICONS[ev.type] ?? '📅'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={cn(
                        'text-sm font-medium',
                        ev.status === 'COMPLETED' ? 'text-slate-500 line-through' : 'text-white',
                      )}>
                        {ev.title}
                      </p>
                      {ev.recurrence !== 'NONE' && (
                        <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-lg">
                          {ev.recurrence === 'DAILY' ? '↻ Diário' : ev.recurrence === 'WEEKLY' ? '↻ Semanal' : '↻ Mensal'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(ev.startAt)}</p>
                    {ev.location && <p className="text-xs text-slate-500 mt-0.5">📍 {ev.location}</p>}
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                    {ev.status === 'PENDING' && (
                      <button onClick={() => handleComplete(ev.id)} className="text-slate-500 hover:text-primary-400 transition-colors" title="Concluir">
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => handleDelete(ev.id)} className="text-slate-500 hover:text-red-400 transition-colors" title="Remover">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <Calendar className="w-10 h-10 text-slate-700" />
              <p className="text-slate-400">Nenhum evento encontrado</p>
              <button onClick={() => setShowModal(true)} className="text-primary-400 text-sm hover:underline">
                Criar primeiro evento
              </button>
            </div>
          )}
        </div>
      </div>

      {showModal && <AddEventModal onClose={() => setShowModal(false)} onSuccess={load} />}
    </div>
  )
}
