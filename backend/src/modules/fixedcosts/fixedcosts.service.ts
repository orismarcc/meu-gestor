import { prisma } from '../../shared/db/prisma'
import { NotFoundError } from '../../shared/utils/errors'
import type { CreateFixedCostInput } from './fixedcosts.schema'

export async function createFixedCost(userId: string, data: CreateFixedCostInput) {
  return prisma.fixedCost.create({ data: { userId, ...data } })
}

export async function getFixedCosts(userId: string, activeOnly = true) {
  return prisma.fixedCost.findMany({
    where: { userId, ...(activeOnly ? { isActive: true } : {}) },
    orderBy: { name: 'asc' },
  })
}

export async function updateFixedCost(userId: string, id: string, data: Partial<CreateFixedCostInput>) {
  const cost = await prisma.fixedCost.findFirst({ where: { id, userId } })
  if (!cost) throw new NotFoundError('Custo fixo')
  return prisma.fixedCost.update({ where: { id }, data })
}

export async function deleteFixedCost(userId: string, id: string) {
  const cost = await prisma.fixedCost.findFirst({ where: { id, userId } })
  if (!cost) throw new NotFoundError('Custo fixo')
  await prisma.fixedCost.delete({ where: { id } })
}

export async function getTotalFixedCosts(userId: string): Promise<number> {
  const costs = await prisma.fixedCost.findMany({ where: { userId, isActive: true } })
  return costs.reduce((sum, c) => sum + Number(c.amount), 0)
}
