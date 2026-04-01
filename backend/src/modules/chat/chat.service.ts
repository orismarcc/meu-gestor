import { prisma } from '../../shared/db/prisma'
import { parseMessage, type ParsedMessage } from './nlp.parser'
import { createTransaction } from '../financial/financial.service'
import { createEvent } from '../agenda/agenda.service'
import { createGoal } from '../goals/goals.service'
import { getSummary } from '../financial/financial.service'
import { generateProjection } from '../projection/projection.service'
import { getUpcomingEvents } from '../agenda/agenda.service'
import { format, parseISO, addHours } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface ChatResponse {
  message: string
  action?: string
  data?: unknown
  parsed?: ParsedMessage
  requiresConfirmation?: boolean
}

export async function processMessage(userId: string, text: string): Promise<ChatResponse> {
  const parsed = parseMessage(text)

  // Save user message
  await prisma.chatMessage.create({
    data: { userId, role: 'USER', content: text, intent: parsed.intent, metadata: parsed as Record<string, unknown> },
  })

  let response: ChatResponse

  switch (parsed.intent) {
    case 'ADD_EXPENSE': {
      if (!parsed.amount) {
        response = {
          message: 'Entendi que você quer registrar uma despesa, mas não consegui identificar o valor. Pode informar? Ex: "Gastei R$ 50 no mercado"',
          parsed,
        }
        break
      }
      const tx = await createTransaction(userId, {
        type: 'EXPENSE',
        amount: parsed.amount,
        category: parsed.category ?? 'Outros',
        description: parsed.description,
        date: parsed.date ?? new Date().toISOString(),
        isRecurring: false,
      })
      const dateLabel = parsed.date ? format(new Date(parsed.date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR }) : 'hoje'
      response = {
        message: `✅ Despesa registrada! **R$ ${parsed.amount.toFixed(2)}** em **${parsed.category ?? 'Outros'}** em ${dateLabel}.`,
        action: 'TRANSACTION_CREATED',
        data: tx,
        parsed,
      }
      break
    }

    case 'ADD_INCOME': {
      if (!parsed.amount) {
        response = {
          message: 'Entendi uma receita, mas não encontrei o valor. Tente: "Recebi R$ 3.000 de salário"',
          parsed,
        }
        break
      }
      const tx = await createTransaction(userId, {
        type: 'INCOME',
        amount: parsed.amount,
        category: parsed.category ?? 'Renda',
        description: parsed.description,
        date: parsed.date ?? new Date().toISOString(),
        isRecurring: false,
      })
      response = {
        message: `✅ Receita registrada! **R$ ${parsed.amount.toFixed(2)}** em **${parsed.category ?? 'Renda'}**.`,
        action: 'TRANSACTION_CREATED',
        data: tx,
        parsed,
      }
      break
    }

    case 'ADD_EVENT': {
      const startAt = parsed.eventDate
        ? `${parsed.eventDate}T${parsed.eventTime ?? '09:00'}:00`
        : new Date().toISOString()

      const event = await createEvent(userId, {
        title: parsed.eventTitle ?? text,
        type: (parsed.eventType as 'MEETING' | 'TASK' | 'REMINDER' | 'EVENT') ?? 'EVENT',
        startAt,
        recurrence: 'NONE',
      })

      const dateLabel = format(new Date(startAt), "dd/MM 'às' HH:mm", { locale: ptBR })
      response = {
        message: `📅 Agendado! **${event.title}** em ${dateLabel}.`,
        action: 'EVENT_CREATED',
        data: event,
        parsed,
      }
      break
    }

    case 'CREATE_GOAL': {
      const goal = await createGoal(userId, {
        title: parsed.goalTitle ?? text,
        targetAmount: parsed.goalAmount ?? 1000,
        currentAmount: 0,
      })
      response = {
        message: `🎯 Meta criada! **${goal.title}** — R$ ${Number(goal.targetAmount).toFixed(2)}. Vou acompanhar seu progresso!`,
        action: 'GOAL_CREATED',
        data: goal,
        parsed,
      }
      break
    }

    case 'QUERY_BALANCE': {
      const summary = await getSummary(userId)
      response = {
        message: `💰 **Saldo atual do mês:** R$ ${summary.balance.toFixed(2)}\n\n📈 Receitas: R$ ${summary.income.toFixed(2)}\n📉 Despesas: R$ ${summary.expense.toFixed(2)}`,
        action: 'BALANCE_SHOWN',
        data: summary,
        parsed,
      }
      break
    }

    case 'QUERY_PROJECTION': {
      const projection = await generateProjection(userId, 6)
      const nextMonth = projection.projections[0]
      response = {
        message: `📊 **Projeção para os próximos 6 meses:**\n\nSaldo atual: R$ ${projection.currentBalance.toFixed(2)}\nProjeção no próximo mês: R$ ${nextMonth?.cumulativeBalance.toFixed(2) ?? '-'}\n\n${projection.insights.join('\n')}`,
        action: 'PROJECTION_SHOWN',
        data: projection,
        parsed,
      }
      break
    }

    case 'QUERY_UPCOMING': {
      const events = await getUpcomingEvents(userId, 5)
      if (events.length === 0) {
        response = { message: '📅 Você não tem compromissos próximos agendados.', parsed }
        break
      }
      const list = events
        .map((e) => `• **${e.title}** — ${format(e.startAt, "dd/MM 'às' HH:mm", { locale: ptBR })}`)
        .join('\n')
      response = {
        message: `📅 **Seus próximos compromissos:**\n\n${list}`,
        action: 'UPCOMING_SHOWN',
        data: events,
        parsed,
      }
      break
    }

    default: {
      response = {
        message: `Hmm, não entendi muito bem. Você pode tentar:\n\n💸 "Gastei R$ 50 no mercado"\n💰 "Recebi R$ 3000 de salário"\n📅 "Agendar reunião amanhã às 14h"\n📊 "Qual meu saldo?"\n🔮 "Fazer projeção do futuro"`,
        parsed,
      }
    }
  }

  // Save assistant response
  await prisma.chatMessage.create({
    data: { userId, role: 'ASSISTANT', content: response.message, intent: parsed.intent },
  })

  return response
}

export async function getChatHistory(userId: string, limit = 50) {
  return prisma.chatMessage.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    take: limit,
  })
}
