# Meu Gestor

Sistema de gestão pessoal com foco em **finanças**, **planejamento futuro** e **organização de rotina**. Self-hosted, modular e extensível.

## Funcionalidades

- **Finanças** — registro manual de receitas, despesas e transferências com categorias
- **Cartões de Crédito** — controle de faturas inseridas manualmente, parcelas e datas
- **Projeção Financeira** — previsão de saldo para os próximos 6-24 meses com gráficos e alertas
- **Metas** — criação e acompanhamento de objetivos financeiros com progresso
- **Agenda** — eventos, tarefas, lembretes e reuniões com recorrência
- **Chat Inteligente** — interação em linguagem natural (texto e voz) para registrar dados e consultar informações
- **Insights automáticos** — análises e sugestões geradas automaticamente com base nos seus dados

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Backend | Node.js 20, TypeScript, Fastify |
| Banco de dados | PostgreSQL 16 |
| ORM | Prisma |
| Autenticação | JWT (self-hosted) |
| Validação | Zod |
| Frontend | Next.js 14, React 18 |
| Estilização | TailwindCSS |
| Gráficos | Recharts |

## Instalação rápida (Docker)

```bash
# 1. Clone o repositório
git clone https://github.com/orismarcc/meu-gestor.git
cd meu-gestor

# 2. Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env com suas configurações (especialmente JWT_SECRET)

# 3. Suba os containers
docker compose up -d

# 4. Acesse
# Frontend: http://localhost:3000
# Backend API: http://localhost:3001
# Health: http://localhost:3001/health
```

## Desenvolvimento local

### Backend

```bash
cd backend

# Instale as dependências
npm install

# Configure o banco
cp .env.example .env
# Edite DATABASE_URL com suas credenciais PostgreSQL

# Execute as migrations
npm run db:migrate

# Inicie em modo dev
npm run dev
```

### Frontend

```bash
cd frontend

# Instale as dependências
npm install

# Configure
cp .env.local.example .env.local

# Inicie em modo dev
npm run dev
```

## Variáveis de ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `DATABASE_URL` | URL de conexão PostgreSQL | — |
| `JWT_SECRET` | Chave secreta JWT (mín. 32 chars) | — |
| `JWT_EXPIRES_IN` | Expiração do token | `7d` |
| `PORT` | Porta do backend | `3001` |
| `FRONTEND_URL` | URL do frontend (CORS) | `http://localhost:3000` |
| `NEXT_PUBLIC_API_URL` | URL da API (frontend) | `http://localhost:3001` |

## Chat — exemplos de comandos

| Comando | Ação |
|---------|------|
| `Gastei R$ 50 no mercado hoje` | Registra despesa de R$ 50 em Alimentação |
| `Recebi R$ 3000 de salário` | Registra receita |
| `Paguei R$ 1200 de aluguel` | Registra despesa em Moradia |
| `Agendar reunião amanhã às 14h` | Cria evento na agenda |
| `Qual meu saldo?` | Mostra resumo financeiro do mês |
| `Fazer projeção do futuro` | Mostra projeção dos próximos meses |
| `Quais meus próximos eventos?` | Lista compromissos futuros |

## Arquitetura

```
meu-gestor/
├── backend/
│   ├── prisma/              # Schema e migrations
│   └── src/
│       ├── modules/         # Módulos de funcionalidade
│       │   ├── auth/        # Autenticação JWT
│       │   ├── financial/   # Transações
│       │   ├── creditcard/  # Cartões de crédito
│       │   ├── fixedcosts/  # Custos fixos
│       │   ├── projection/  # Projeção financeira
│       │   ├── agenda/      # Eventos e tarefas
│       │   ├── goals/       # Metas financeiras
│       │   ├── chat/        # Chat + NLP parser
│       │   └── insights/    # Insights automáticos
│       └── shared/          # Config, DB, middleware
├── frontend/
│   ├── app/                 # Páginas Next.js (App Router)
│   ├── components/          # Componentes reutilizáveis
│   ├── contexts/            # Context API (Auth)
│   └── lib/                 # Utilitários e cliente API
├── docker-compose.yml
└── .env.example
```

## Escalabilidade futura

A arquitetura modular foi projetada para suportar:
- Integração com Open Finance / bancos
- Multi-usuário (família)
- App mobile (React Native)
- Notificações push
- Integração com WhatsApp via webhook
