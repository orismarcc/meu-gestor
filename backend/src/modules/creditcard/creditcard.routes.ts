import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { AppError } from '../../shared/utils/errors'
import { createCreditCardSchema, createInvoiceSchema } from './creditcard.schema'
import {
  createCreditCard,
  getCreditCards,
  getCreditCardById,
  deleteCreditCard,
  createInvoice,
  markInvoicePaid,
} from './creditcard.service'

export async function creditCardRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.get('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const cards = await getCreditCards(user.sub)
    return reply.send({ cards })
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const body = createCreditCardSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const card = await createCreditCard(user.sub, body.data)
      return reply.status(201).send({ card })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.get('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      const card = await getCreditCardById(user.sub, id)
      return reply.send({ card })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.delete('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      await deleteCreditCard(user.sub, id)
      return reply.status(204).send()
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.post('/:id/invoices', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    const body = createInvoiceSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const invoice = await createInvoice(user.sub, id, body.data)
      return reply.status(201).send({ invoice })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.patch('/invoices/:invoiceId/pay', async (request, reply) => {
    const user = request.user as { sub: string }
    const { invoiceId } = request.params as { invoiceId: string }
    try {
      const invoice = await markInvoicePaid(user.sub, invoiceId)
      return reply.send({ invoice })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })
}
