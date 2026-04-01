'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/layout/Header'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import {
  Plus,
  Loader2,
  ArrowUpCircle,
  ArrowDownCircle,
  Filter,
  Trash2,
  Search,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface Transaction {
  id: string
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  amount: number
  category: string
  description?: string
  date: string
  isRecurring: boolean
}

const CATEGORIES = [
  'Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Saúde',
  'Investimentos', 'Educação', 'Vestuário', 'Serviços', 'Outros',
]

const TYPE_LABELS = {
  INCOME: 'Receita',
  EXPENSE: 'Despesa',
  TRANSFER: 'Transferência',
}

function TransactionRow({ tx, onDelete }: { tx: Transaction; onDelete: (id: string) => void }) {
  const isIncome = tx.type === 'INCOME'
  return (
    <div className="flex items-center gap-4 p-4 rounded-xl hover:bg-slate-800/50 transition-colors group">
      <div className={cn(
        'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
        isIncome ? 'bg-green-500/10' : 'bg-red-500/10',
      )}>
        {isIncome
          ? <ArrowUpCircle className="w-5 h-5 text-green-400" />
          : <ArrowDownCircle className="w-5 h-5 text-red-400" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium truncate">{tx.description ?? tx.category}</p>
        <p className="text-slate-400 text-xs">{tx.category} · {formatDate(tx.date)}</p>
      </div>
      <p className={cn('font-semibold text-sm', isIncome ? 'text-green-400' : 'text-red-400')}>
        {isIncome ? '+' : '-'}{formatCurrency(Number(tx.amount))}
      </p>
      <button
        onClick={() => onDelete(tx.id)}
        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-all ml-2"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}

function AddTransactionModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    type: 'EXPENSE',
    amount: '',
    category: 'Alimentação',
    description: '',
    date: new Date().toISOString().split('T')[0],
    isRecurring: false,
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.amount || isNaN(Number(form.amount))) {
      toast.error('Informe um valor válido')
      return
    }
    setSaving(true)
    try {
      await api.post('/api/transactions', {
        ...form,
        amount: Number(form.amount),
        date: new Date(form.date).toISOString(),
      })
      toast.success('Transação registrada!')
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
        <h2 className="text-white font-semibold text-lg mb-5">Nova transação</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type */}
          <div className="grid grid-cols-2 gap-2">
            {(['EXPENSE', 'INCOME'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className={cn(
                  'py-2 rounded-xl text-sm font-medium border transition-colors',
                  form.type === t
                    ? t === 'INCOME'
                      ? 'bg-green-600/20 border-green-500 text-green-400'
                      : 'bg-red-600/20 border-red-500 text-red-400'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500',
                )}
              >
                {TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          {/* Amount */}
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              required
              placeholder="0,00"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Categoria</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
            >
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Descrição</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Opcional"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
            />
          </div>

          {/* Date */}
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Data</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
            />
          </div>

          {/* Recurring */}
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setForm((f) => ({ ...f, isRecurring: !f.isRecurring }))}
              className={cn(
                'w-10 h-5 rounded-full transition-colors relative',
                form.isRecurring ? 'bg-primary-600' : 'bg-slate-700',
              )}
            >
              <div className={cn(
                'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all',
                form.isRecurring ? 'left-5' : 'left-0.5',
              )} />
            </div>
            <span className="text-sm text-slate-300">Recorrente</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white font-medium transition-colors">
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function FinancasPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')

  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (typeFilter) params.set('type', typeFilter)
      const res = await api.get(`/api/transactions?${params}`)
      setTransactions(res.data.data)
      setTotal(res.data.meta.total)
    } catch {
      toast.error('Erro ao carregar transações')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page, typeFilter])

  async function handleDelete(id: string) {
    try {
      await api.delete(`/api/transactions/${id}`)
      toast.success('Removido!')
      load()
    } catch {
      toast.error('Erro ao remover')
    }
  }

  const filtered = search
    ? transactions.filter((t) =>
        t.description?.toLowerCase().includes(search.toLowerCase()) ||
        t.category.toLowerCase().includes(search.toLowerCase()),
      )
    : transactions

  return (
    <div className="flex flex-col">
      <Header title="Finanças" subtitle="Controle suas transações" />
      <div className="p-4 md:p-6 space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-card border border-surface-border rounded-xl pl-10 pr-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500"
            />
          </div>
          <div className="flex gap-2">
            {(['', 'INCOME', 'EXPENSE'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={cn(
                  'px-3 py-2 rounded-xl text-sm border transition-colors',
                  typeFilter === t
                    ? 'bg-primary-600/20 border-primary-500 text-primary-400'
                    : 'border-surface-border text-slate-400 hover:border-slate-600',
                )}
              >
                {t === '' ? 'Todos' : t === 'INCOME' ? 'Receitas' : 'Despesas'}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova
          </button>
        </div>

        {/* List */}
        <div className="gradient-card rounded-2xl overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-7 h-7 text-primary-500 animate-spin" />
            </div>
          ) : filtered.length > 0 ? (
            <div className="divide-y divide-surface-border">
              {filtered.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} onDelete={handleDelete} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <ArrowDownCircle className="w-10 h-10 text-slate-700" />
              <p className="text-slate-400">Nenhuma transação encontrada</p>
              <button
                onClick={() => setShowModal(true)}
                className="text-primary-400 text-sm hover:underline"
              >
                Adicionar primeira transação
              </button>
            </div>
          )}
        </div>

        {/* Pagination */}
        {total > 20 && (
          <div className="flex justify-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-4 py-2 rounded-xl border border-surface-border text-slate-400 hover:bg-slate-800 disabled:opacity-40 text-sm transition-colors"
            >
              Anterior
            </button>
            <button
              disabled={page * 20 >= total}
              onClick={() => setPage((p) => p + 1)}
              className="px-4 py-2 rounded-xl border border-surface-border text-slate-400 hover:bg-slate-800 disabled:opacity-40 text-sm transition-colors"
            >
              Próxima
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <AddTransactionModal onClose={() => setShowModal(false)} onSuccess={load} />
      )}
    </div>
  )
}
