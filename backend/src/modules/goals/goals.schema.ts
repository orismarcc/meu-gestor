import { z } from 'zod'

export const createGoalSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  description: z.string().optional(),
  targetAmount: z.number().positive('Valor meta deve ser positivo'),
  currentAmount: z.number().min(0).default(0),
  targetDate: z.string().datetime().or(z.string().date()).optional(),
})

export const updateGoalSchema = createGoalSchema.partial()

export type CreateGoalInput = z.infer<typeof createGoalSchema>
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>
