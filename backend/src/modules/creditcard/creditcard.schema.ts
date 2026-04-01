import { z } from 'zod'

export const createCreditCardSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  limit: z.number().positive('Limite deve ser positivo'),
  closingDay: z.number().int().min(1).max(31),
  dueDay: z.number().int().min(1).max(31),
})

export const createInvoiceSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  totalAmount: z.number().positive(),
  dueDate: z.string().datetime().or(z.string().date()),
  isPaid: z.boolean().default(false),
})

export type CreateCreditCardInput = z.infer<typeof createCreditCardSchema>
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>
