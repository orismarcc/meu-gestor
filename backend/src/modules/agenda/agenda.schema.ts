import { z } from 'zod'

export const createEventSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  description: z.string().optional(),
  location: z.string().optional(),
  type: z.enum(['MEETING', 'TASK', 'REMINDER', 'EVENT']).default('EVENT'),
  startAt: z.string().datetime().or(z.string()),
  endAt: z.string().datetime().or(z.string()).optional(),
  recurrence: z.enum(['NONE', 'DAILY', 'WEEKLY', 'MONTHLY']).default('NONE'),
  notifyBefore: z.number().int().positive().optional(),
})

export const updateEventSchema = createEventSchema.partial().extend({
  status: z.enum(['PENDING', 'COMPLETED', 'CANCELLED']).optional(),
})

export const eventFiltersSchema = z.object({
  type: z.enum(['MEETING', 'TASK', 'REMINDER', 'EVENT']).optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'CANCELLED']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
})

export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
export type EventFilters = z.infer<typeof eventFiltersSchema>
