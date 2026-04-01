import { prisma } from '../../shared/db/prisma'
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { generateProjection } from '../projection/projection.service'
import { getGoals } from '../goals/goals.service'

export interface Insight {
  id: string
  type: 'warning' | 'success' | 'info' | 'tip'
  title: string
  message: string
  priority: number
}

export async function generateInsights(userId: string): Promise<Insight[]> {
  const insights: Insight[] = []
  const now = new Date()

  // 1. Category spending analysis
  const currentMonthStart = startOfMonth(now)
  const currentMonthEnd = endOfMonth(now)
  const prevMonthStart = startOfMonth(subMonths(now, 1))
  const prevMonthEnd = endOfMonth(subMonths(now, 1))

  const [currentTxs, prevTxs] = await Promise.all([
    prisma.transaction.findMany({ where: { userId, date: { gte: currentMonthStart, lte: currentMonthEnd } } }),
    prisma.transaction.findMany({ where: { userId, date: { gte: prevMonthStart, lte: prevMonthEnd } } }),
  ])

  const currentIncome = currentTxs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0)
  const currentExpense = currentTxs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0)
  const prevExpense = prevTxs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0)

  // 2. High spending alert
  if (currentIncome > 0 && currentExpense > currentIncome * 0.9) {
    insights.push({
      id: 'high-expense-ratio',
      type: 'warning',
      title: 'Gastos elevados',
      message: `Você está gastando ${((currentExpense / currentIncome) * 100).toFixed(0)}% da sua renda este mês. Recomendamos manter abaixo de 70%.`,
      priority: 10,
    })
  }

  // 3. Month comparison
  if (prevExpense > 0 && currentExpense > prevExpense * 1.2) {
    insights.push({
      id: 'expense-increase',
      type: 'warning',
      title: 'Aumento nos gastos',
      message: `Seus gastos aumentaram ${(((currentExpense - prevExpense) / prevExpense) * 100).toFixed(0)}% em relação ao mês passado.`,
      priority: 8,
    })
  }

  // 4. Category analysis
  const byCategory = currentTxs
    .filter((t) => t.type === 'EXPENSE')
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount)
        return acc
      },
      {} as Record<string, number>,
    )

  const topCategory = Object.entries(byCategory).sort(([, a], [, b]) => b - a)[0]
  if (topCategory && currentIncome > 0 && topCategory[1] > currentIncome * 0.3) {
    insights.push({
      id: 'top-category',
      type: 'info',
      title: `Alto gasto em ${topCategory[0]}`,
      message: `Você gastou R$ ${topCategory[1].toFixed(2)} em ${topCategory[0]} este mês (${((topCategory[1] / currentIncome) * 100).toFixed(0)}% da renda).`,
      priority: 6,
    })
  }

  // 5. Projection-based alerts
  try {
    const projection = await generateProjection(userId, 6)
    const negativeMonths = projection.projections.filter((p) => p.cumulativeBalance < 0)
    if (negativeMonths.length > 0) {
      insights.push({
        id: 'future-negative-balance',
        type: 'warning',
        title: 'Risco de saldo negativo',
        message: `Com base nos seus padrões, seu saldo pode ficar negativo em ${negativeMonths[0].month}. Considere reduzir gastos.`,
        priority: 9,
      })
    }

    if (projection.currentBalance > 0 && projection.projections.every((p) => p.cumulativeBalance > 0)) {
      insights.push({
        id: 'healthy-projection',
        type: 'success',
        title: 'Finanças saudáveis',
        message: `Parabéns! Sua projeção financeira está positiva para os próximos 6 meses. Continue assim!`,
        priority: 3,
      })
    }
  } catch {
    // Not enough data for projection
  }

  // 6. Goal progress
  try {
    const goals = await getGoals(userId)
    const atRiskGoals = goals.filter((g) => g.status === 'at_risk' || g.status === 'behind')
    if (atRiskGoals.length > 0) {
      insights.push({
        id: 'goal-at-risk',
        type: 'warning',
        title: `${atRiskGoals.length} meta(s) em risco`,
        message: `As metas "${atRiskGoals.map((g) => g.title).join(', ')}" estão atrasadas. Revise seu planejamento.`,
        priority: 7,
      })
    }

    const completedGoals = goals.filter((g) => g.status === 'completed')
    if (completedGoals.length > 0) {
      insights.push({
        id: 'goal-completed',
        type: 'success',
        title: 'Meta atingida!',
        message: `Você completou a meta "${completedGoals[completedGoals.length - 1].title}". Parabéns!`,
        priority: 5,
      })
    }
  } catch {
    // No goals
  }

  // 7. No income this month
  if (currentIncome === 0 && currentTxs.length > 0) {
    insights.push({
      id: 'no-income',
      type: 'info',
      title: 'Nenhuma receita registrada',
      message: 'Você ainda não registrou receitas este mês. Adicione sua renda para análises mais precisas.',
      priority: 4,
    })
  }

  // 8. Positive balance tip
  const balance = currentIncome - currentExpense
  if (balance > 0 && currentIncome > 0) {
    const savingsRate = (balance / currentIncome) * 100
    insights.push({
      id: 'savings-rate',
      type: savingsRate >= 20 ? 'success' : 'tip',
      title: `Taxa de poupança: ${savingsRate.toFixed(0)}%`,
      message:
        savingsRate >= 20
          ? `Excelente! Você está poupando ${savingsRate.toFixed(0)}% da renda este mês.`
          : `Sua taxa de poupança é de ${savingsRate.toFixed(0)}%. O ideal é poupar pelo menos 20% da renda.`,
      priority: 2,
    })
  }

  return insights.sort((a, b) => b.priority - a.priority)
}
