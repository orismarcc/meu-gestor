import { format, subDays, addDays, startOfWeek, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export type Intent =
  | 'ADD_EXPENSE'
  | 'ADD_INCOME'
  | 'ADD_EVENT'
  | 'CREATE_GOAL'
  | 'QUERY_BALANCE'
  | 'QUERY_TRANSACTIONS'
  | 'QUERY_PROJECTION'
  | 'QUERY_UPCOMING'
  | 'COMPLETE_EVENT'
  | 'UNKNOWN'

export interface ParsedMessage {
  intent: Intent
  amount?: number
  category?: string
  description?: string
  date?: string
  eventTitle?: string
  eventDate?: string
  eventTime?: string
  eventType?: string
  goalTitle?: string
  goalAmount?: number
  goalDate?: string
  confidence: number
  raw: string
}

// --- Category map (Portuguese keywords → standard category) ---
const CATEGORY_MAP: Record<string, string> = {
  mercado: 'Alimentação', supermercado: 'Alimentação', comida: 'Alimentação', restaurante: 'Alimentação',
  almoço: 'Alimentação', jantar: 'Alimentação', lanche: 'Alimentação', padaria: 'Alimentação',
  ifood: 'Alimentação', delivery: 'Alimentação', pizza: 'Alimentação',
  gasolina: 'Transporte', combustível: 'Transporte', uber: 'Transporte', táxi: 'Transporte',
  ônibus: 'Transporte', metrô: 'Transporte', carro: 'Transporte', moto: 'Transporte',
  aluguel: 'Moradia', condomínio: 'Moradia', água: 'Moradia', luz: 'Moradia', energia: 'Moradia',
  internet: 'Moradia', internet: 'Moradia', netflix: 'Lazer', spotify: 'Lazer',
  cinema: 'Lazer', show: 'Lazer', balada: 'Lazer', viagem: 'Lazer', hotel: 'Lazer',
  farmácia: 'Saúde', médico: 'Saúde', hospital: 'Saúde', academia: 'Saúde', remédio: 'Saúde',
  faculdade: 'Educação', curso: 'Educação', livro: 'Educação',
  roupa: 'Vestuário', sapato: 'Vestuário', tênis: 'Vestuário',
  salário: 'Salário', freela: 'Renda Extra', freelance: 'Renda Extra',
}

function guessCategory(text: string): string {
  const lower = text.toLowerCase()
  for (const [keyword, category] of Object.entries(CATEGORY_MAP)) {
    if (lower.includes(keyword)) return category
  }
  return 'Outros'
}

// --- Date resolution ---
function resolveDate(text: string): string {
  const lower = text.toLowerCase()
  const today = new Date()

  if (lower.includes('hoje')) return format(today, 'yyyy-MM-dd')
  if (lower.includes('ontem')) return format(subDays(today, 1), 'yyyy-MM-dd')
  if (lower.includes('amanhã')) return format(addDays(today, 1), 'yyyy-MM-dd')
  if (lower.includes('segunda')) return format(getNextWeekday(1), 'yyyy-MM-dd')
  if (lower.includes('terça')) return format(getNextWeekday(2), 'yyyy-MM-dd')
  if (lower.includes('quarta')) return format(getNextWeekday(3), 'yyyy-MM-dd')
  if (lower.includes('quinta')) return format(getNextWeekday(4), 'yyyy-MM-dd')
  if (lower.includes('sexta')) return format(getNextWeekday(5), 'yyyy-MM-dd')
  if (lower.includes('sábado')) return format(getNextWeekday(6), 'yyyy-MM-dd')
  if (lower.includes('domingo')) return format(getNextWeekday(0), 'yyyy-MM-dd')

  // dd/mm or dd/mm/yyyy
  const dateMatch = text.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/)
  if (dateMatch) {
    const day = dateMatch[1].padStart(2, '0')
    const month = dateMatch[2].padStart(2, '0')
    const year = dateMatch[3] ?? format(today, 'yyyy')
    return `${year}-${month}-${day}`
  }

  return format(today, 'yyyy-MM-dd')
}

function getNextWeekday(targetDay: number): Date {
  const today = new Date()
  const current = today.getDay()
  let diff = targetDay - current
  if (diff <= 0) diff += 7
  return addDays(today, diff)
}

function resolveTime(text: string): string | undefined {
  const match = text.match(/(\d{1,2})(?::(\d{2}))?\s*h(?:oras?)?/i)
  if (match) {
    const hour = match[1].padStart(2, '0')
    const min = (match[2] ?? '00').padStart(2, '0')
    return `${hour}:${min}`
  }
  return undefined
}

// --- Amount extraction ---
function extractAmount(text: string): number | undefined {
  // "R$ 120,50" or "120 reais" or "R$120" or "120,00"
  const patterns = [
    /R\$\s*(\d+(?:[.,]\d+)?)/i,
    /(\d+(?:[.,]\d+)?)\s*(?:reais|real|r\$)/i,
    /(?:^|\s)(\d+(?:[.,]\d+)?)(?:\s|$)/,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      const raw = match[1].replace(',', '.')
      const value = parseFloat(raw)
      if (!isNaN(value) && value > 0) return value
    }
  }
  return undefined
}

// --- Intent detection ---
const EXPENSE_TRIGGERS = [
  'gastei', 'gasto', 'paguei', 'pagar', 'comprei', 'comprar', 'despesa', 'saída',
  'debitou', 'débito', 'cobrou', 'fatura',
]
const INCOME_TRIGGERS = [
  'recebi', 'receber', 'entrou', 'ganho', 'ganhei', 'salário', 'renda', 'receita',
  'pagamento recebido', 'transferência recebida',
]
const EVENT_TRIGGERS = [
  'agendar', 'agendei', 'reunião', 'compromisso', 'lembrete', 'tarefa', 'criar tarefa',
  'marcar', 'agendar', 'evento', 'consulta', 'comprar',
]
const QUERY_BALANCE_TRIGGERS = ['saldo', 'quanto tenho', 'meu saldo', 'quanto sobrou', 'balanço']
const QUERY_PROJECTION_TRIGGERS = ['projeção', 'futuro', 'previsão', 'próximos meses', 'quanto vou ter']
const QUERY_UPCOMING_TRIGGERS = ['próximos eventos', 'agenda', 'meus compromissos', 'o que tenho']
const GOAL_TRIGGERS = ['meta', 'objetivo', 'quero guardar', 'economizar', 'poupar']

function detectIntent(text: string): { intent: Intent; confidence: number } {
  const lower = text.toLowerCase()

  if (EXPENSE_TRIGGERS.some((t) => lower.includes(t))) return { intent: 'ADD_EXPENSE', confidence: 0.9 }
  if (INCOME_TRIGGERS.some((t) => lower.includes(t))) return { intent: 'ADD_INCOME', confidence: 0.9 }
  if (EVENT_TRIGGERS.some((t) => lower.includes(t)) && !EXPENSE_TRIGGERS.some((t) => lower.includes(t)))
    return { intent: 'ADD_EVENT', confidence: 0.8 }
  if (GOAL_TRIGGERS.some((t) => lower.includes(t))) return { intent: 'CREATE_GOAL', confidence: 0.85 }
  if (QUERY_BALANCE_TRIGGERS.some((t) => lower.includes(t))) return { intent: 'QUERY_BALANCE', confidence: 0.95 }
  if (QUERY_PROJECTION_TRIGGERS.some((t) => lower.includes(t))) return { intent: 'QUERY_PROJECTION', confidence: 0.9 }
  if (QUERY_UPCOMING_TRIGGERS.some((t) => lower.includes(t))) return { intent: 'QUERY_UPCOMING', confidence: 0.85 }

  return { intent: 'UNKNOWN', confidence: 0.0 }
}

// --- Main parser ---
export function parseMessage(text: string): ParsedMessage {
  const { intent, confidence } = detectIntent(text)
  const amount = extractAmount(text)
  const date = resolveDate(text)
  const category = guessCategory(text)

  const base: ParsedMessage = { intent, confidence, raw: text, date }

  switch (intent) {
    case 'ADD_EXPENSE':
    case 'ADD_INCOME':
      return {
        ...base,
        amount,
        category,
        description: text,
      }

    case 'ADD_EVENT': {
      const time = resolveTime(text)
      const eventDate = resolveDate(text)

      // Extract event title by removing trigger words and date/time/amount references
      let title = text
        .replace(/agendar|marcar|criar?|lembrete de|reunião|tarefa|compromisso/gi, '')
        .replace(/amanhã|hoje|ontem|segunda|terça|quarta|quinta|sexta|sábado|domingo/gi, '')
        .replace(/\d{1,2}h(?:oras?)?|\d{1,2}:\d{2}/gi, '')
        .replace(/R\$\s*\d+(?:[.,]\d+)?/gi, '')
        .trim()
      if (!title) title = text

      return {
        ...base,
        eventTitle: title,
        eventDate,
        eventTime: time,
        eventType: text.toLowerCase().includes('reunião') ? 'MEETING'
          : text.toLowerCase().includes('tarefa') ? 'TASK'
          : text.toLowerCase().includes('lembrete') ? 'REMINDER'
          : 'EVENT',
      }
    }

    case 'CREATE_GOAL': {
      return {
        ...base,
        goalTitle: text,
        goalAmount: amount,
      }
    }

    default:
      return base
  }
}
