'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/layout/Header'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import api from '@/lib/api'
import {
  ArrowUpCircle,
  ArrowDownCircle,
  Wallet,
  TrendingUp,
  Calendar,
  Target,
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  Loader2,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts'
import Link from 'next/link'

interface Summary {
  income: number
  expense: number
  balance: number
  byCategory: Record<string, number>
  last6Months: { month: string; income: number; expense: number }[]
}

interface Event {
  id: string
  title: string
  type: string
  startAt: string
  status: string
}

interface Goal {
  id: string
  title: string
  progress: number
  targetAmount: number
  currentAmount: number
  status: string
}

interface Insight {
  id: string
  type: 'warning' | 'success' | 'info' | 'tip'
  title: string
  message: string
}

const insightIcons = {
  warning: AlertTriangle,
  success: CheckCircle2,
  info: Info,
  tip: Lightbulb,
}

const insightColors = {
  warning: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  success: 'text-primary-400 bg-primary-400/10 border-primary-400/20',
  info: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  tip: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
}

function StatCard({
  title,
  value,
  icon: Icon,
  colorClass,
}: {
  title: string
  value: string
  icon: React.ElementType
  colorClass: string
}) {
  return (
    <div className="gradient-card rounded-2xl p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-slate-400 text-sm">{title}</p>
        <p className="text-white text-xl font-bold mt-0.5">{value}</p>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [events, setEvents] = useState<Event[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [insights, setInsights] = useState<Insight[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAll() {
      try {
        const [summaryRes, eventsRes, goalsRes, insightsRes] = await Promise.all([
          api.get('/api/transactions/summary'),
          api.get('/api/events/upcoming?limit=4'),
          api.get('/api/goals'),
          api.get('/api/insights'),
        ])
        setSummary(summaryRes.data.summary)
        setEvents(eventsRes.data.events)
        setGoals(goalsRes.data.goals.slice(0, 3))
        setInsights(insightsRes.data.insights.slice(0, 4))
      } catch {
        // silent
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <Header
        title="Dashboard"
        subtitle={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
      />

      <div className="p-4 md:p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Receitas do mês"
            value={formatCurrency(summary?.income ?? 0)}
            icon={ArrowUpCircle}
            colorClass="income-gradient"
          />
          <StatCard
            title="Despesas do mês"
            value={formatCurrency(summary?.expense ?? 0)}
            icon={ArrowDownCircle}
            colorClass="expense-gradient"
          />
          <StatCard
            title="Saldo do mês"
            value={formatCurrency(summary?.balance ?? 0)}
            icon={Wallet}
            colorClass="balance-gradient"
          />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Area chart - evolution */}
          <div className="gradient-card rounded-2xl p-5">
            <h2 className="text-white font-semibold mb-4">Evolução dos últimos 6 meses</h2>
            {summary?.last6Months && summary.last6Months.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={summary.last6Months}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                    labelStyle={{ color: '#f1f5f9' }}
                    formatter={(v: number) => formatCurrency(v)}
                  />
                  <Area type="monotone" dataKey="income" stroke="#22c55e" fill="url(#incomeGrad)" strokeWidth={2} name="Receita" />
                  <Area type="monotone" dataKey="expense" stroke="#ef4444" fill="url(#expenseGrad)" strokeWidth={2} name="Despesa" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-slate-500 text-sm">
                Sem dados suficientes ainda
              </div>
            )}
          </div>

          {/* Bar chart - by category */}
          <div className="gradient-card rounded-2xl p-5">
            <h2 className="text-white font-semibold mb-4">Gastos por categoria</h2>
            {summary?.byCategory && Object.keys(summary.byCategory).length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={Object.entries(summary.byCategory)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 6)
                    .map(([name, value]) => ({ name, value }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                    formatter={(v: number) => formatCurrency(v)}
                  />
                  <Bar dataKey="value" fill="#22c55e" radius={[4, 4, 0, 0]} name="Gasto" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-slate-500 text-sm">
                Nenhuma despesa registrada
              </div>
            )}
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Upcoming events */}
          <div className="gradient-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold">Próximos eventos</h2>
              <Link href="/agenda" className="text-primary-400 text-xs hover:underline">Ver todos</Link>
            </div>
            {events.length > 0 ? (
              <ul className="space-y-3">
                {events.map((ev) => (
                  <li key={ev.id} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4 text-primary-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate">{ev.title}</p>
                      <p className="text-xs text-slate-400">{formatDateTime(ev.startAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 text-sm">Nenhum compromisso próximo</p>
            )}
          </div>

          {/* Goals */}
          <div className="gradient-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold">Metas</h2>
              <Link href="/metas" className="text-primary-400 text-xs hover:underline">Ver todas</Link>
            </div>
            {goals.length > 0 ? (
              <ul className="space-y-4">
                {goals.map((goal) => (
                  <li key={goal.id}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm text-white truncate">{goal.title}</span>
                      <span className="text-xs text-slate-400 ml-2">{goal.progress.toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all"
                        style={{ width: `${Math.min(goal.progress, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatCurrency(Number(goal.currentAmount))} / {formatCurrency(Number(goal.targetAmount))}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 py-4 text-center">
                <Target className="w-8 h-8 text-slate-600" />
                <p className="text-slate-500 text-sm">Nenhuma meta criada</p>
                <Link href="/metas" className="text-primary-400 text-xs hover:underline">Criar meta</Link>
              </div>
            )}
          </div>

          {/* Insights */}
          <div className="gradient-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold">Insights</h2>
              <TrendingUp className="w-4 h-4 text-primary-400" />
            </div>
            {insights.length > 0 ? (
              <ul className="space-y-3">
                {insights.slice(0, 3).map((insight) => {
                  const Icon = insightIcons[insight.type]
                  return (
                    <li
                      key={insight.id}
                      className={`flex items-start gap-3 p-3 rounded-xl border ${insightColors[insight.type]}`}
                    >
                      <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-medium">{insight.title}</p>
                        <p className="text-xs opacity-80 mt-0.5 leading-relaxed">{insight.message}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-slate-500 text-sm">Adicione mais dados para gerar insights</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
