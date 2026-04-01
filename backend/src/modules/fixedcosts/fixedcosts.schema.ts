import { z } from 'zod'

export const createFixedCostSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  amount: z.number().positive('Valor deve ser positivo'),
  category: z.string().min(1, 'Categoria é obrigatória'),
  dueDay: z.number().int().min(1).max(31).optional(),
  isActive: z.boolean().default(true),
})

export type CreateFixedCostInput = z.infer<typeof createFixedCostSchema>
