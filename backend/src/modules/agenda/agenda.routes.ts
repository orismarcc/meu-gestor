import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { AppError } from '../../shared/utils/errors'
import { createEventSchema, updateEventSchema, eventFiltersSchema } from './agenda.schema'
import {
  createEvent,
  getEvents,
  getUpcomingEvents,
  getEventById,
  updateEvent,
  completeEvent,
  deleteEvent,
} from './agenda.service'

export async function agendaRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.get('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const filters = eventFiltersSchema.safeParse(request.query)
    if (!filters.success) return reply.status(422).send({ error: 'Validation error', issues: filters.error.flatten() })
    const events = await getEvents(user.sub, filters.data)
    return reply.send({ events })
  })

  app.get('/upcoming', async (request, reply) => {
    const user = request.user as { sub: string }
    const query = request.query as { limit?: string }
    const events = await getUpcomingEvents(user.sub, query.limit ? parseInt(query.limit) : 5)
    return reply.send({ events })
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const body = createEventSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const event = await createEvent(user.sub, body.data)
      return reply.status(201).send({ event })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.get('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      const event = await getEventById(user.sub, id)
      return reply.send({ event })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.put('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    const body = updateEventSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const event = await updateEvent(user.sub, id, body.data)
      return reply.send({ event })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.patch('/:id/complete', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      const event = await completeEvent(user.sub, id)
      return reply.send({ event })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.delete('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      await deleteEvent(user.sub, id)
      return reply.status(204).send()
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })
}
