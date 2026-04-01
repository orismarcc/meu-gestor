'use client'

import { useEffect, useRef, useState } from 'react'
import Header from '@/components/layout/Header'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Send, Mic, MicOff, Bot, User, Loader2, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import ReactMarkdown from 'react-markdown'

// Inline since this page doesn't import from a package
function MarkdownText({ content }: { content: string }) {
  return (
    <div className="prose prose-invert prose-sm max-w-none leading-relaxed">
      {content.split('\n').map((line, i) => {
        if (line.startsWith('**') && line.endsWith('**')) {
          return <p key={i} className="font-semibold text-white">{line.slice(2, -2)}</p>
        }
        if (line.startsWith('• ')) {
          return <p key={i} className="ml-2">{line}</p>
        }
        return <p key={i} className={line === '' ? 'mb-1' : ''}>{line || '\u00A0'}</p>
      })}
    </div>
  )
}

interface Message {
  id: string
  role: 'USER' | 'ASSISTANT'
  content: string
  intent?: string
  createdAt: string
}

const SUGGESTIONS = [
  'Qual meu saldo?',
  'Gastei R$ 50 no mercado hoje',
  'Recebi R$ 3000 de salário',
  'Agendar reunião amanhã às 14h',
  'Fazer projeção do futuro',
  'Quais meus próximos eventos?',
]

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [listening, setListening] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  useEffect(() => {
    api.get('/api/chat/history?limit=50').then((res) => {
      setMessages(res.data.messages)
    }).catch(() => {}).finally(() => setLoadingHistory(false))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim()
    if (!content) return

    setInput('')
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'USER',
      content,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await api.post('/api/chat/message', { message: content })
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ASSISTANT',
        content: res.data.message,
        intent: res.data.parsed?.intent,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch {
      toast.error('Erro ao processar mensagem')
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id))
    } finally {
      setLoading(false)
    }
  }

  function toggleVoice() {
    if (typeof window === 'undefined') return
    const SpeechRecognition = (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition; webkitSpeechRecognition?: typeof window.SpeechRecognition }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: typeof window.SpeechRecognition }).webkitSpeechRecognition

    if (!SpeechRecognition) {
      toast.error('Seu navegador não suporta reconhecimento de voz')
      return
    }

    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'pt-BR'
    recognition.continuous = false
    recognition.interimResults = false

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      setInput(transcript)
      setListening(false)
    }

    recognition.onerror = () => {
      toast.error('Erro no reconhecimento de voz')
      setListening(false)
    }

    recognition.onend = () => setListening(false)

    recognitionRef.current = recognition
    recognition.start()
    setListening(true)
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Chat IA" subtitle="Controle seu gestor por texto ou voz" />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
          {loadingHistory ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            /* Welcome state */
            <div className="flex flex-col items-center gap-6 py-10">
              <div className="w-16 h-16 rounded-2xl bg-primary-600/20 border border-primary-500/30 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-primary-400" />
              </div>
              <div className="text-center">
                <h2 className="text-white text-xl font-semibold mb-2">Olá! Sou seu assistente financeiro</h2>
                <p className="text-slate-400 max-w-sm">
                  Fale comigo em linguagem natural para registrar gastos, receitas, agendamentos e muito mais.
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 w-full max-w-xl">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-left p-3 rounded-xl bg-surface-card border border-surface-border hover:border-primary-500/50 hover:bg-primary-500/5 text-slate-300 text-sm transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={cn('flex gap-3', msg.role === 'USER' ? 'flex-row-reverse' : 'flex-row')}
              >
                {/* Avatar */}
                <div className={cn(
                  'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5',
                  msg.role === 'USER'
                    ? 'bg-primary-600'
                    : 'bg-slate-700 border border-slate-600',
                )}>
                  {msg.role === 'USER'
                    ? <User className="w-4 h-4 text-white" />
                    : <Bot className="w-4 h-4 text-primary-400" />}
                </div>

                {/* Bubble */}
                <div className={cn(
                  'max-w-[80%] rounded-2xl px-4 py-3',
                  msg.role === 'USER'
                    ? 'bg-primary-600 text-white rounded-tr-sm'
                    : 'bg-surface-card border border-surface-border text-slate-200 rounded-tl-sm',
                )}>
                  {msg.role === 'ASSISTANT'
                    ? <MarkdownText content={msg.content} />
                    : <p className="text-sm">{msg.content}</p>}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-slate-700 border border-slate-600 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-primary-400" />
              </div>
              <div className="bg-surface-card border border-surface-border rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center h-5">
                  <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Suggestions after first message */}
        {messages.length > 0 && (
          <div className="px-4 md:px-6 pb-2 flex gap-2 overflow-x-auto">
            {SUGGESTIONS.slice(0, 4).map((s) => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                disabled={loading}
                className="flex-shrink-0 text-xs px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:border-primary-500/50 transition-colors disabled:opacity-40"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 md:p-6 pt-2 border-t border-surface-border">
          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage() }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoice}
              className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors',
                listening
                  ? 'bg-red-500/20 border border-red-500 text-red-400 animate-pulse'
                  : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600',
              )}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Ouvindo...' : 'Digite uma mensagem...'}
              disabled={loading || listening}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 transition-colors disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="w-10 h-10 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-40 flex items-center justify-center text-white transition-colors flex-shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
