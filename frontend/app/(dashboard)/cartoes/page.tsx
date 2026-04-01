'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/layout/Header'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Loader2, CreditCard, Trash2, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Invoice {
  id: string
  month: number
  year: number
  totalAmount: number
  isPaid: boolean
  dueDate: string
}

interface Card {
  id: string
  name: string
  limit: number
  closingDay: number
  dueDay: number
  invoices: Invoice[]
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

function AddCardModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ name: '', limit: '', closingDay: '1', dueDay: '10' })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/api/credit-cards', {
        name: form.name,
        limit: Number(form.limit),
        closingDay: Number(form.closingDay),
        dueDay: Number(form.dueDay),
      })
      toast.success('Cartão adicionado!')
      onSuccess(); onClose()
    } catch { toast.error('Erro') }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-md gradient-card rounded-2xl p-6">
        <h2 className="text-white font-semibold text-lg mb-5">Novo cartão</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Nome do cartão', key: 'name', type: 'text', placeholder: 'Ex: Nubank' },
            { label: 'Limite (R$)', key: 'limit', type: 'number', placeholder: '5000' },
            { label: 'Dia de fechamento', key: 'closingDay', type: 'number', placeholder: '1' },
            { label: 'Dia de vencimento', key: 'dueDay', type: 'number', placeholder: '10' },
          ].map(({ label, key, type, placeholder }) => (
            <div key={key}>
              <label className="text-sm text-slate-300 mb-1.5 block">{label}</label>
              <input
                required type={type} placeholder={placeholder}
                value={form[key as keyof typeof form]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500"
              />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white font-medium">
              {saving ? 'Salvando...' : 'Adicionar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddInvoiceModal({ cardId, onClose, onSuccess }: { cardId: string; onClose: () => void; onSuccess: () => void }) {
  const now = new Date()
  const [form, setForm] = useState({
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
    totalAmount: '',
    dueDate: '',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post(`/api/credit-cards/${cardId}/invoices`, {
        month: Number(form.month), year: Number(form.year),
        totalAmount: Number(form.totalAmount),
        dueDate: new Date(form.dueDate).toISOString(),
      })
      toast.success('Fatura registrada!')
      onSuccess(); onClose()
    } catch { toast.error('Erro') }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-sm gradient-card rounded-2xl p-6">
        <h2 className="text-white font-semibold text-lg mb-5">Registrar fatura</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-slate-300 mb-1.5 block">Mês</label>
              <select value={form.month} onChange={(e) => setForm((f) => ({ ...f, month: e.target.value }))}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500">
                {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-slate-300 mb-1.5 block">Ano</label>
              <input type="number" value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500" />
            </div>
          </div>
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Valor total (R$)</label>
            <input required type="number" step="0.01" value={form.totalAmount} onChange={(e) => setForm((f) => ({ ...f, totalAmount: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500" placeholder="850" />
          </div>
          <div>
            <label className="text-sm text-slate-300 mb-1.5 block">Vencimento</label>
            <input required type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-500" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white font-medium">
              {saving ? '...' : 'Registrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function CartoesPage() {
  const [cards, setCards] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [addInvoiceId, setAddInvoiceId] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await api.get('/api/credit-cards')
      setCards(res.data.cards)
    } catch { toast.error('Erro') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  async function handleDelete(id: string) {
    try {
      await api.delete(`/api/credit-cards/${id}`)
      toast.success('Removido')
      load()
    } catch { toast.error('Erro') }
  }

  async function handlePayInvoice(invoiceId: string) {
    try {
      await api.patch(`/api/credit-cards/invoices/${invoiceId}/pay`)
      toast.success('Fatura marcada como paga!')
      load()
    } catch { toast.error('Erro') }
  }

  return (
    <div className="flex flex-col">
      <Header title="Cartões de Crédito" subtitle="Controle suas faturas manualmente" />
      <div className="p-4 md:p-6">
        <div className="flex justify-end mb-4">
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" />
            Novo cartão
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
          </div>
        ) : cards.length > 0 ? (
          <div className="space-y-4">
            {cards.map((card) => (
              <div key={card.id} className="gradient-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-700 to-primary-500 flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{card.name}</h3>
                      <p className="text-slate-400 text-xs">Limite: {formatCurrency(Number(card.limit))} · Fecha dia {card.closingDay} · Vence dia {card.dueDay}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setAddInvoiceId(card.id)} className="text-xs text-primary-400 hover:underline">+ Fatura</button>
                    <button onClick={() => handleDelete(card.id)} className="text-slate-500 hover:text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {card.invoices.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">Faturas recentes</p>
                    {card.invoices.map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                        <div>
                          <p className="text-white text-sm">{MONTHS[inv.month - 1]} {inv.year}</p>
                          <p className="text-xs text-slate-400">Venc: {formatDate(inv.dueDate)}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="text-white font-semibold">{formatCurrency(Number(inv.totalAmount))}</p>
                          {inv.isPaid ? (
                            <span className="flex items-center gap-1 text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded-lg">
                              <Check className="w-3 h-3" /> Paga
                            </span>
                          ) : (
                            <button onClick={() => handlePayInvoice(inv.id)}
                              className="text-xs text-primary-400 bg-primary-400/10 border border-primary-400/20 px-2 py-1 rounded-lg hover:bg-primary-400/20 transition-colors">
                              Marcar paga
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">Nenhuma fatura registrada ainda</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <CreditCard className="w-12 h-12 text-slate-700" />
            <p className="text-slate-400">Nenhum cartão cadastrado</p>
            <button onClick={() => setShowAdd(true)} className="text-primary-400 text-sm hover:underline">Adicionar cartão</button>
          </div>
        )}
      </div>

      {showAdd && <AddCardModal onClose={() => setShowAdd(false)} onSuccess={load} />}
      {addInvoiceId && <AddInvoiceModal cardId={addInvoiceId} onClose={() => setAddInvoiceId(null)} onSuccess={load} />}
    </div>
  )
}
