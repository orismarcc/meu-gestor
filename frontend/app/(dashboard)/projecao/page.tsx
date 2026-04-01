'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/layout/Header'
import { formatCurrency } from '@/lib/utils'
import api from '@/lib/api'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { AlertTriangle, CheckCircle2, Info, Lightbulb, Loader2, TrendingUp } from 'lucide-react'

interface MonthProjection {
  month: string
  income: number
  fixedExpenses: number
  variableExpenses: number
  totalExpenses: number
  balance: number
  cumulativeBalance: number
  risk: 'low' | 'medium' | 'high'
}

interface Projection {
  currentBalance: number
  averageIncome: number
  averageVariableExpense: number
  projections: MonthProjection[]
  insights: string[]
}

const riskColors = {
  low: 'text-green-400 bg-green-400/10',
  medium: 'text-amber-400 bg-amber-400/10',
  high: 'text-red-400 bg-red-400/10',
}

const riskLabels = {
  low: 'Baixo', medium: 'Médio', high: 'Alto',
}

export default function ProjecaoPage() {
  const [data, setData] = useState<Projection | null>(null)
  const [months, setMonths] = useState(6)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const res = await api.get(`/api/projection?months=${months}`)
      setData(res.data.projection)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [months])

  return (
    <div className="flex flex-col">
      <Header title="Projeção Financeira" subtitle="Veja o futuro das suas finanças" />
      <div className="p-4 md:p-6 space-y-5">
        {/* Controls */}
        <div className="flex items-center gap-3">
          <span className="text-slate-400 text-sm">Projetar:</span>
          {[3, 6, 12].map((m) => (
            <button
              key={m}
              onClick={() => setMonths(m)}
              className={`px-4 py-2 rounded-xl text-sm border transition-colors ${
                months === m
                  ? 'bg-primary-600/20 border-primary-500 text-primary-400'
                  : 'border-surface-border text-slate-400 hover:border-slate-600'
              }`}
            >
              {m} meses
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
          </div>
        ) : data ? (
          <>
            {/* Summary stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="gradient-card rounded-2xl p-5">
                <p className="text-slate-400 text-sm mb-1">Saldo atual</p>
                <p className={`text-2xl font-bold ${data.currentBalance >= 0 ? 'text-white' : 'text-red-400'}`}>
                  {formatCurrency(data.currentBalance)}
                </p>
              </div>
              <div className="gradient-card rounded-2xl p-5">
                <p className="text-slate-400 text-sm mb-1">Renda média mensal</p>
                <p className="text-2xl font-bold text-green-400">{formatCurrency(data.averageIncome)}</p>
              </div>
              <div className="gradient-card rounded-2xl p-5">
                <p className="text-slate-400 text-sm mb-1">Gasto variável médio</p>
                <p className="text-2xl font-bold text-red-400">{formatCurrency(data.averageVariableExpense)}</p>
              </div>
            </div>

            {/* Chart */}
            <div className="gradient-card rounded-2xl p-5">
              <h2 className="text-white font-semibold mb-4">Saldo acumulado projetado</h2>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={data.projections}>
                  <defs>
                    <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                  <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                    formatter={(v: number, name: string) => [formatCurrency(v), name]}
                  />
                  <Area type="monotone" dataKey="cumulativeBalance" stroke="#22c55e" fill="url(#balGrad)" strokeWidth={2} name="Saldo acumulado" />
                  <Area type="monotone" dataKey="income" stroke="#3b82f6" fill="none" strokeWidth={1.5} strokeDasharray="4 4" name="Receita média" />
                  <Area type="monotone" dataKey="totalExpenses" stroke="#f59e0b" fill="none" strokeWidth={1.5} strokeDasharray="4 4" name="Despesa total" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Month by month table */}
            <div className="gradient-card rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-surface-border">
                <h2 className="text-white font-semibold">Detalhamento mensal</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-surface-border">
                      {['Mês', 'Receita', 'Fixos', 'Variáveis', 'Total Gastos', 'Resultado', 'Saldo Acum.', 'Risco'].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-slate-400 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.projections.map((p) => (
                      <tr key={p.month} className="border-b border-surface-border/50 hover:bg-slate-800/30">
                        <td className="px-4 py-3 text-white font-medium">{p.month}</td>
                        <td className="px-4 py-3 text-green-400">{formatCurrency(p.income)}</td>
                        <td className="px-4 py-3 text-slate-300">{formatCurrency(p.fixedExpenses)}</td>
                        <td className="px-4 py-3 text-slate-300">{formatCurrency(p.variableExpenses)}</td>
                        <td className="px-4 py-3 text-red-400">{formatCurrency(p.totalExpenses)}</td>
                        <td className={`px-4 py-3 font-medium ${p.balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {formatCurrency(p.balance)}
                        </td>
                        <td className={`px-4 py-3 font-bold ${p.cumulativeBalance >= 0 ? 'text-white' : 'text-red-400'}`}>
                          {formatCurrency(p.cumulativeBalance)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-lg text-xs font-medium ${riskColors[p.risk]}`}>
                            {riskLabels[p.risk]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Insights */}
            {data.insights.length > 0 && (
              <div className="gradient-card rounded-2xl p-5">
                <h2 className="text-white font-semibold mb-4">Análise automática</h2>
                <ul className="space-y-3">
                  {data.insights.map((insight, i) => (
                    <li key={i} className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-xl">
                      <TrendingUp className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" />
                      <p className="text-slate-300 text-sm leading-relaxed">{insight}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <TrendingUp className="w-12 h-12 text-slate-700" />
            <p className="text-slate-400">Sem dados suficientes para projeção</p>
            <p className="text-slate-500 text-sm">Adicione transações e custos fixos para ver a projeção</p>
          </div>
        )}
      </div>
    </div>
  )
}
