import { prisma } from '../../shared/db/prisma'
import { startOfMonth, endOfMonth, addMonths, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { getTotalFixedCosts } from '../fixedcosts/fixedcosts.service'

interface MonthProjection {
  month: string
  monthKey: string
  income: number
  fixedExpenses: number
  variableExpenses: number
  totalExpenses: number
  balance: number
  cumulativeBalance: number
  risk: 'low' | 'medium' | 'high'
}

interface ProjectionResult {
  currentBalance: number
  projections: MonthProjection[]
  insights: string[]
  averageVariableExpense: number
  averageIncome: number
}

async function getAverageForLast3Months(userId: string): Promise<{ income: number; variable: number }> {
  const now = new Date()
  let totalIncome = 0
  let totalVariable = 0

  for (let i = 1; i <= 3; i++) {
    const targetDate = addMonths(now, -i)
    const start = startOfMonth(targetDate)
    const end = endOfMonth(targetDate)

    const txs = await prisma.transaction.findMany({
      where: { userId, date: { gte: start, lte: end } },
    })

    totalIncome += txs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0)
    totalVariable += txs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0)
  }

  return {
    income: totalIncome / 3,
    variable: totalVariable / 3,
  }
}

async function getCurrentBalance(userId: string): Promise<number> {
  const txs = await prisma.transaction.findMany({ where: { userId } })
  const income = txs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0)
  const expense = txs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0)
  return income - expense
}

export async function generateProjection(userId: string, months = 6): Promise<ProjectionResult> {
  const [averages, fixedCosts, currentBalance] = await Promise.all([
    getAverageForLast3Months(userId),
    getTotalFixedCosts(userId),
    getCurrentBalance(userId),
  ])

  const projections: MonthProjection[] = []
  let cumulativeBalance = currentBalance
  const insights: string[] = []
  const now = new Date()

  for (let i = 1; i <= months; i++) {
    const targetDate = addMonths(now, i)
    const monthLabel = format(targetDate, 'MMM/yy', { locale: ptBR })
    const monthKey = format(targetDate, 'yyyy-MM')

    const income = averages.income
    const variableExpenses = averages.variable
    const totalExpenses = fixedCosts + variableExpenses
    const balance = income - totalExpenses
    cumulativeBalance += balance

    let risk: 'low' | 'medium' | 'high' = 'low'
    if (cumulativeBalance < 0) risk = 'high'
    else if (cumulativeBalance < averages.income) risk = 'medium'

    projections.push({
      month: monthLabel,
      monthKey,
      income,
      fixedExpenses: fixedCosts,
      variableExpenses,
      totalExpenses,
      balance,
      cumulativeBalance,
      risk,
    })
  }

  // Generate insights
  const negativeMonths = projections.filter((p) => p.cumulativeBalance < 0)
  if (negativeMonths.length > 0) {
    insights.push(
      `⚠️ Atenção: seu saldo ficará negativo a partir de ${negativeMonths[0].month}. Revise seus gastos.`,
    )
  }

  const savings = projections.reduce((s, p) => s + p.balance, 0)
  if (savings > 0) {
    insights.push(
      `✅ Nos próximos ${months} meses, você pode economizar até R$ ${savings.toFixed(2)}.`,
    )
  }

  if (averages.variable > averages.income * 0.6) {
    insights.push(
      `💡 Seus gastos variáveis representam mais de 60% da sua renda. Tente reduzir para aumentar sua reserva.`,
    )
  }

  if (fixedCosts > averages.income * 0.5) {
    insights.push(
      `💡 Seus custos fixos estão acima de 50% da sua renda média. Considere revisar contratos e assinaturas.`,
    )
  }

  return {
    currentBalance,
    averageIncome: averages.income,
    averageVariableExpense: averages.variable,
    projections,
    insights,
  }
}

export async function simulateGoalProjection(
  userId: string,
  targetAmount: number,
  monthlyContribution: number,
): Promise<{ monthsNeeded: number; achievableDate: string; feasible: boolean }> {
  const averages = await getAverageForLast3Months(userId)
  const fixedCosts = await getTotalFixedCosts(userId)
  const availableMonthly = averages.income - fixedCosts - averages.variable

  if (availableMonthly <= 0) {
    return { monthsNeeded: -1, achievableDate: 'Inviável no momento', feasible: false }
  }

  const contribution = Math.min(monthlyContribution, availableMonthly)
  const monthsNeeded = Math.ceil(targetAmount / contribution)
  const date = addMonths(new Date(), monthsNeeded)

  return {
    monthsNeeded,
    achievableDate: format(date, "MMMM 'de' yyyy", { locale: ptBR }),
    feasible: contribution >= monthlyContribution,
  }
}
