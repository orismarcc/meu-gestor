import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { processMessage, getChatHistory } from './chat.service'

export async function chatRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.post('/message', async (request, reply) => {
    const user = request.user as { sub: string }
    const body = request.body as { message?: string }

    if (!body.message || body.message.trim().length === 0) {
      return reply.status(422).send({ error: 'Mensagem não pode ser vazia' })
    }

    if (body.message.length > 500) {
      return reply.status(422).send({ error: 'Mensagem muito longa (máx. 500 caracteres)' })
    }

    const response = await processMessage(user.sub, body.message.trim())
    return reply.send(response)
  })

  app.get('/history', async (request, reply) => {
    const user = request.user as { sub: string }
    const query = request.query as { limit?: string }
    const history = await getChatHistory(user.sub, query.limit ? parseInt(query.limit) : 50)
    return reply.send({ messages: history })
  })
}
