import { prisma } from '../../shared/db/prisma'
import { AppError, NotFoundError } from '../../shared/utils/errors'
import type { CreateTransactionInput, UpdateTransactionInput, TransactionFilters } from './financial.schema'
import { startOfMonth, endOfMonth, subMonths } from 'date-fns'

export async function createTransaction(userId: string, data: CreateTransactionInput) {
  const transaction = await prisma.transaction.create({
    data: {
      userId,
      type: data.type,
      amount: data.amount,
      category: data.category,
      subcategory: data.subcategory,
      description: data.description,
      date: new Date(data.date),
      isRecurring: data.isRecurring,
      recurringDay: data.recurringDay,
      creditCardId: data.creditCardId,
      installmentOf: data.installmentOf,
      installmentNum: data.installmentNum,
      totalInstallments: data.totalInstallments,
    },
  })
  return transaction
}

export async function getTransactions(userId: string, filters: TransactionFilters) {
  const where: Record<string, unknown> = { userId }

  if (filters.type) where.type = filters.type
  if (filters.category) where.category = filters.category
  if (filters.startDate || filters.endDate) {
    where.date = {}
    if (filters.startDate) (where.date as Record<string, unknown>).gte = new Date(filters.startDate)
    if (filters.endDate) (where.date as Record<string, unknown>).lte = new Date(filters.endDate)
  }

  const skip = (filters.page - 1) * filters.limit

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
      skip,
      take: filters.limit,
      include: { creditCard: { select: { name: true } } },
    }),
    prisma.transaction.count({ where }),
  ])

  return {
    data: transactions,
    meta: {
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages: Math.ceil(total / filters.limit),
    },
  }
}

export async function getTransactionById(userId: string, id: string) {
  const transaction = await prisma.transaction.findFirst({ where: { id, userId } })
  if (!transaction) throw new NotFoundError('Transação')
  return transaction
}

export async function updateTransaction(userId: string, id: string, data: UpdateTransactionInput) {
  const existing = await prisma.transaction.findFirst({ where: { id, userId } })
  if (!existing) throw new NotFoundError('Transação')

  return prisma.transaction.update({
    where: { id },
    data: {
      ...data,
      date: data.date ? new Date(data.date) : undefined,
    },
  })
}

export async function deleteTransaction(userId: string, id: string) {
  const existing = await prisma.transaction.findFirst({ where: { id, userId } })
  if (!existing) throw new NotFoundError('Transação')
  await prisma.transaction.delete({ where: { id } })
}

export async function getSummary(userId: string, month?: number, year?: number) {
  const now = new Date()
  const targetMonth = month ?? now.getMonth() + 1
  const targetYear = year ?? now.getFullYear()

  const startDate = new Date(targetYear, targetMonth - 1, 1)
  const endDate = endOfMonth(startDate)

  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: { gte: startDate, lte: endDate },
    },
  })

  const income = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const expense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const byCategory = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount)
        return acc
      },
      {} as Record<string, number>,
    )

  // Last 6 months for chart
  const last6Months = []
  for (let i = 5; i >= 0; i--) {
    const d = subMonths(startDate, i)
    const start = startOfMonth(d)
    const end = endOfMonth(d)
    const monthTxs = await prisma.transaction.findMany({
      where: { userId, date: { gte: start, lte: end } },
    })
    last6Months.push({
      month: d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      income: monthTxs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0),
      expense: monthTxs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0),
    })
  }

  return {
    month: targetMonth,
    year: targetYear,
    income,
    expense,
    balance: income - expense,
    byCategory,
    last6Months,
  }
}
