# RecruitME Backend API

Backend completo para a plataforma **RecruitME** - uma aplicação que centraliza e democratiza o acesso a programas de capacitação tecnológica, conectando **instituições** e **estudantes** de forma eficiente.

## 🎯 Visão Geral

Esta API fornece todos os recursos necessários para gerenciar uma plataforma de formação em TI, incluindo:

- **Autenticação** com OAuth Manus
- **Perfis diferenciados** para estudantes e empresas
- **Gerenciamento de programas** de formação (cursos, bootcamps, graduações)
- **Sistema de candidaturas** para programas
- **Matching inteligente** entre perfis de estudantes e programas disponíveis
- **Sistema de alertas** automáticos sobre novos programas compatíveis

## 🛠️ Tecnologias

| Tecnologia | Descrição |
|------------|-----------|
| **Node.js 22** | Runtime JavaScript |
| **TypeScript** | Tipagem estática |
| **Express 4** | Framework web |
| **tRPC 11** | Type-safe API com contratos end-to-end |
| **Drizzle ORM** | ORM moderno para TypeScript |
| **MySQL/TiDB** | Banco de dados relacional |
| **Zod** | Validação de schemas |
| **Vitest** | Framework de testes |

## 📊 Modelo de Dados

### Entidades Principais

**Users** - Usuários do sistema (estudantes, empresas, admins)
- `id`, `openId`, `name`, `email`, `role`, `loginMethod`

**StudentProfiles** - Perfil detalhado de estudantes
- `userId`, `bio`, `experienceLevel`, `preferredModality`, `interests`, `skills`

**CompanyProfiles** - Perfil de empresas/instituições
- `userId`, `companyName`, `description`, `website`, `logoUrl`, `sector`, `size`, `verified`

**Programs** - Programas de formação oferecidos
- `companyId`, `title`, `description`, `programType`, `modality`, `duration`, `targetAudience`, `requirements`, `tags`, `status`, `applicationDeadline`, `vacancies`

**Applications** - Candidaturas de estudantes
- `studentId`, `programId`, `status`, `coverLetter`, `resumeUrl`, `notes`

**Alerts** - Alertas de programas compatíveis
- `studentId`, `programId`, `matchScore`, `reason`, `read`

**Categories** - Categorias/Tags para classificação
- `name`, `slug`, `description`, `icon`

## 🔌 Endpoints da API

### Autenticação

```typescript
// Obter usuário atual
trpc.auth.me.useQuery()

// Fazer logout
trpc.auth.logout.useMutation()
```

### Perfil de Estudante

```typescript
// Obter perfil
trpc.student.getProfile.useQuery()

// Criar perfil
trpc.student.createProfile.useMutation({
  bio: string,
  experienceLevel: "iniciante" | "intermediario" | "avancado",
  preferredModality: "presencial" | "remoto" | "hibrido" | "qualquer",
  interests: string[],
  skills: string[]
})

// Atualizar perfil
trpc.student.updateProfile.useMutation({ ... })

// Obter alertas
trpc.student.getAlerts.useQuery({ unreadOnly?: boolean })

// Marcar alerta como lido
trpc.student.markAlertRead.useMutation({ alertId: number })
```

### Perfil de Empresa

```typescript
// Obter perfil
trpc.company.getProfile.useQuery()

// Criar perfil (converte usuário para role "company")
trpc.company.createProfile.useMutation({
  companyName: string,
  description?: string,
  website?: string,
  logoUrl?: string,
  sector?: string,
  size?: "pequena" | "media" | "grande"
})

// Atualizar perfil
trpc.company.updateProfile.useMutation({ ... })

// Listar todas empresas (público)
trpc.company.listAll.useQuery()
```

### Programas

```typescript
// Listar programas (público)
trpc.programs.list.useQuery({
  status?: string,
  programType?: string
})

// Obter programa por ID (público)
trpc.programs.getById.useQuery({ id: number })

// Criar programa (apenas empresas)
trpc.programs.create.useMutation({
  title: string,
  description: string,
  programType: "curso" | "bootcamp" | "graduacao" | "pos-graduacao" | "workshop" | "outro",
  modality: "presencial" | "remoto" | "hibrido",
  duration?: string,
  targetAudience?: string,
  requirements?: string,
  benefits?: string,
  tags?: string[],
  status?: "aberto" | "encerrado" | "em-breve",
  applicationDeadline?: Date,
  startDate?: Date,
  endDate?: Date,
  editalUrl?: string,
  externalUrl?: string,
  vacancies?: number
})

// Atualizar programa (apenas empresa dona)
trpc.programs.update.useMutation({ id: number, data: { ... } })

// Deletar programa (apenas empresa dona)
trpc.programs.delete.useMutation({ id: number })

// Obter meus programas (empresa)
trpc.programs.getMyPrograms.useQuery()

// Obter candidaturas de um programa (empresa)
trpc.programs.getApplications.useQuery({ programId: number })
```

### Candidaturas

```typescript
// Criar candidatura
trpc.applications.create.useMutation({
  programId: number,
  coverLetter?: string,
  resumeUrl?: string
})

// Obter minhas candidaturas
trpc.applications.getMyApplications.useQuery()

// Obter candidatura por ID
trpc.applications.getById.useQuery({ id: number })

// Atualizar status (apenas empresa)
trpc.applications.updateStatus.useMutation({
  applicationId: number,
  status: "pendente" | "em-analise" | "aceito" | "rejeitado" | "cancelado",
  notes?: string
})
```

### Categorias

```typescript
// Listar categorias (público)
trpc.categories.list.useQuery()

// Criar categoria (apenas admin)
trpc.categories.create.useMutation({
  name: string,
  slug: string,
  description?: string,
  icon?: string
})
```

### Matching

```typescript
// Encontrar programas compatíveis com perfil do estudante
trpc.matching.findMatches.useQuery()
// Retorna: { program, score, reason }[]
```

## 🚀 Como Usar

### Instalação

```bash
# Clonar o repositório
git clone <url-do-repositorio>

# Instalar dependências
cd recruitme-backend
pnpm install

# Configurar variáveis de ambiente
# (DATABASE_URL e outras variáveis já são injetadas automaticamente pela plataforma Manus)

# Executar migrações
pnpm db:push

# Seed inicial de categorias (opcional)
npx tsx seed-categories.mjs
```

### Desenvolvimento

```bash
# Iniciar servidor de desenvolvimento
pnpm dev

# Executar testes
pnpm test

# Build para produção
pnpm build

# Iniciar em produção
pnpm start
```

### Integração com Frontend

O frontend Next.js existente pode ser integrado facilmente com esta API:

1. **Instalar dependências tRPC no frontend:**
```bash
npm install @trpc/client @trpc/react-query @tanstack/react-query
```

2. **Configurar cliente tRPC:**
```typescript
import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from './path-to-backend/server/routers';

export const trpc = createTRPCReact<AppRouter>();
```

3. **Configurar provider:**
```typescript
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { httpBatchLink } from '@trpc/client';

const queryClient = new QueryClient();
const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: 'https://sua-api.com/api/trpc',
    }),
  ],
});

function App() {
  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {/* Seu app */}
      </QueryClientProvider>
    </trpc.Provider>
  );
}
```

4. **Usar nos componentes:**
```typescript
function ProgramList() {
  const { data, isLoading } = trpc.programs.list.useQuery();
  
  if (isLoading) return <div>Carregando...</div>;
  
  return (
    <div>
      {data?.map(item => (
        <div key={item.program.id}>
          <h3>{item.program.title}</h3>
          <p>{item.company?.companyName}</p>
        </div>
      ))}
    </div>
  );
}
```

## 🔐 Autenticação e Autorização

A API utiliza **OAuth Manus** para autenticação e implementa três níveis de acesso:

- **Público** (`publicProcedure`): Endpoints acessíveis sem autenticação
- **Protegido** (`protectedProcedure`): Requer autenticação
- **Empresa** (`companyProcedure`): Apenas usuários com role "company" ou "admin"
- **Admin** (`adminProcedure`): Apenas usuários com role "admin"

## 📝 Algoritmo de Matching

O sistema implementa um algoritmo de matching que calcula um score de compatibilidade entre o perfil do estudante e os programas disponíveis:

- **+20 pontos** por cada interesse do estudante que corresponde às tags do programa
- **+15 pontos** por cada habilidade do estudante que corresponde às tags do programa
- **+10 pontos** se a modalidade preferida corresponde
- **Score máximo:** 100 pontos

Apenas programas com score > 0 são retornados, ordenados por relevância.

## 🧪 Testes

O projeto inclui testes unitários usando Vitest. Exemplo de teste:

```bash
# Executar todos os testes
pnpm test

# Executar em modo watch
pnpm test --watch
```

## 📦 Estrutura do Projeto

```
recruitme-backend/
├── client/                 # Frontend (se houver)
├── drizzle/               # Schema e migrações do banco
│   └── schema.ts
├── server/                # Backend
│   ├── _core/            # Infraestrutura (OAuth, tRPC, etc)
│   ├── db.ts             # Funções auxiliares do banco
│   ├── routers.ts        # Definição dos endpoints tRPC
│   └── *.test.ts         # Testes
├── shared/               # Código compartilhado
├── storage/              # Helpers para S3
├── seed-categories.mjs   # Script de seed
└── package.json
```

## 🔄 Fluxos Principais

### Fluxo de Cadastro de Estudante
1. Usuário faz login via OAuth Manus
2. Cria perfil de estudante com interesses e habilidades
3. Sistema automaticamente busca programas compatíveis
4. Estudante recebe alertas de novos programas

### Fluxo de Cadastro de Empresa
1. Usuário faz login via OAuth Manus
2. Cria perfil de empresa (role muda para "company")
3. Empresa cadastra programas de formação
4. Gerencia candidaturas recebidas

### Fluxo de Candidatura
1. Estudante visualiza programas disponíveis
2. Aplica para programa com carta de apresentação
3. Empresa recebe candidatura
4. Empresa atualiza status (em análise, aceito, rejeitado)

## 🌐 Deploy

Esta API está pronta para deploy na plataforma Manus. Todas as variáveis de ambiente necessárias são injetadas automaticamente:

- `DATABASE_URL` - Conexão com banco de dados
- `JWT_SECRET` - Secret para sessões
- `OAUTH_SERVER_URL` - URL do servidor OAuth
- E outras variáveis do sistema

## 📄 Licença

MIT

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor, abra uma issue ou pull request.

---

**Desenvolvido para o projeto RecruitME** - Democratizando o acesso à formação em TI 🚀
