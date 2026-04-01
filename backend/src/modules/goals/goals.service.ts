import { prisma } from '../../shared/db/prisma'
import { NotFoundError } from '../../shared/utils/errors'
import type { CreateGoalInput, UpdateGoalInput } from './goals.schema'
import { differenceInMonths, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export async function createGoal(userId: string, data: CreateGoalInput) {
  return prisma.goal.create({
    data: {
      userId,
      title: data.title,
      description: data.description,
      targetAmount: data.targetAmount,
      currentAmount: data.currentAmount,
      targetDate: data.targetDate ? new Date(data.targetDate) : null,
    },
  })
}

export async function getGoals(userId: string) {
  const goals = await prisma.goal.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  })

  return goals.map((goal) => {
    const progress = (Number(goal.currentAmount) / Number(goal.targetAmount)) * 100
    const remaining = Number(goal.targetAmount) - Number(goal.currentAmount)

    let status: 'on_track' | 'behind' | 'completed' | 'at_risk' = 'on_track'
    if (goal.isCompleted || Number(goal.currentAmount) >= Number(goal.targetAmount)) {
      status = 'completed'
    } else if (goal.targetDate) {
      const monthsLeft = differenceInMonths(goal.targetDate, new Date())
      const monthlyNeeded = remaining / Math.max(monthsLeft, 1)
      if (monthsLeft <= 0) status = 'behind'
      else if (monthlyNeeded > Number(goal.targetAmount) * 0.3) status = 'at_risk'
    }

    return {
      ...goal,
      progress: Math.min(progress, 100),
      remaining,
      status,
    }
  })
}

export async function getGoalById(userId: string, id: string) {
  const goal = await prisma.goal.findFirst({ where: { id, userId } })
  if (!goal) throw new NotFoundError('Meta')
  return goal
}

export async function updateGoal(userId: string, id: string, data: UpdateGoalInput) {
  const existing = await prisma.goal.findFirst({ where: { id, userId } })
  if (!existing) throw new NotFoundError('Meta')

  const updated = await prisma.goal.update({
    where: { id },
    data: {
      ...data,
      targetDate: data.targetDate ? new Date(data.targetDate) : undefined,
      isCompleted:
        data.currentAmount !== undefined &&
        data.currentAmount >= Number(existing.targetAmount),
    },
  })
  return updated
}

export async function contributeToGoal(userId: string, id: string, amount: number) {
  const goal = await prisma.goal.findFirst({ where: { id, userId } })
  if (!goal) throw new NotFoundError('Meta')

  const newAmount = Number(goal.currentAmount) + amount
  const isCompleted = newAmount >= Number(goal.targetAmount)

  return prisma.goal.update({
    where: { id },
    data: { currentAmount: newAmount, isCompleted },
  })
}

export async function deleteGoal(userId: string, id: string) {
  const existing = await prisma.goal.findFirst({ where: { id, userId } })
  if (!existing) throw new NotFoundError('Meta')
  await prisma.goal.delete({ where: { id } })
}
