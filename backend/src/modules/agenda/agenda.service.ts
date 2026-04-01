import { prisma } from '../../shared/db/prisma'
import { NotFoundError } from '../../shared/utils/errors'
import type { CreateEventInput, UpdateEventInput, EventFilters } from './agenda.schema'
import { addDays, addWeeks, addMonths, startOfDay, endOfDay } from 'date-fns'

export async function createEvent(userId: string, data: CreateEventInput) {
  return prisma.event.create({
    data: {
      userId,
      title: data.title,
      description: data.description,
      location: data.location,
      type: data.type,
      startAt: new Date(data.startAt),
      endAt: data.endAt ? new Date(data.endAt) : null,
      recurrence: data.recurrence,
      notifyBefore: data.notifyBefore,
    },
  })
}

export async function getEvents(userId: string, filters: EventFilters) {
  const where: Record<string, unknown> = { userId }

  if (filters.type) where.type = filters.type
  if (filters.status) where.status = filters.status
  if (filters.startDate || filters.endDate) {
    where.startAt = {}
    if (filters.startDate) (where.startAt as Record<string, unknown>).gte = startOfDay(new Date(filters.startDate))
    if (filters.endDate) (where.startAt as Record<string, unknown>).lte = endOfDay(new Date(filters.endDate))
  }

  return prisma.event.findMany({
    where,
    orderBy: { startAt: 'asc' },
  })
}

export async function getUpcomingEvents(userId: string, limit = 5) {
  return prisma.event.findMany({
    where: {
      userId,
      status: 'PENDING',
      startAt: { gte: new Date() },
    },
    orderBy: { startAt: 'asc' },
    take: limit,
  })
}

export async function getEventById(userId: string, id: string) {
  const event = await prisma.event.findFirst({ where: { id, userId } })
  if (!event) throw new NotFoundError('Evento')
  return event
}

export async function updateEvent(userId: string, id: string, data: UpdateEventInput) {
  const existing = await prisma.event.findFirst({ where: { id, userId } })
  if (!existing) throw new NotFoundError('Evento')

  return prisma.event.update({
    where: { id },
    data: {
      ...data,
      startAt: data.startAt ? new Date(data.startAt) : undefined,
      endAt: data.endAt ? new Date(data.endAt) : undefined,
    },
  })
}

export async function completeEvent(userId: string, id: string) {
  const existing = await prisma.event.findFirst({ where: { id, userId } })
  if (!existing) throw new NotFoundError('Evento')

  const updated = await prisma.event.update({
    where: { id },
    data: { status: 'COMPLETED' },
  })

  // If recurring, create next occurrence
  if (existing.recurrence !== 'NONE') {
    let nextStart: Date
    switch (existing.recurrence) {
      case 'DAILY': nextStart = addDays(existing.startAt, 1); break
      case 'WEEKLY': nextStart = addWeeks(existing.startAt, 1); break
      case 'MONTHLY': nextStart = addMonths(existing.startAt, 1); break
      default: nextStart = existing.startAt
    }

    await prisma.event.create({
      data: {
        userId,
        title: existing.title,
        description: existing.description,
        location: existing.location,
        type: existing.type,
        startAt: nextStart,
        endAt: existing.endAt
          ? new Date(nextStart.getTime() + (existing.endAt.getTime() - existing.startAt.getTime()))
          : null,
        recurrence: existing.recurrence,
        notifyBefore: existing.notifyBefore,
      },
    })
  }

  return updated
}

export async function deleteEvent(userId: string, id: string) {
  const existing = await prisma.event.findFirst({ where: { id, userId } })
  if (!existing) throw new NotFoundError('Evento')
  await prisma.event.delete({ where: { id } })
}
