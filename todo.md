# RecruitME Backend - TODO

## Funcionalidades Principais

### Autenticação e Usuários
- [x] Sistema de autenticação com OAuth Manus
- [x] Cadastro e gerenciamento de usuários (estudantes)
- [x] Cadastro e gerenciamento de empresas/instituições
- [x] Perfis diferenciados (estudante vs empresa)

### Programas de Formação
- [x] CRUD de programas de formação
- [x] Upload e armazenamento de editais (PDFs)
- [x] Campos: título, descrição, instituição, público-alvo, requisitos, prazos, tipo (curso, bootcamp, graduação)
- [x] Status do programa (aberto, encerrado, em breve)

### Perfil de Afinidades
- [x] Sistema de tags/categorias de interesse
- [x] Perfil do estudante com áreas de interesse
- [x] Níveis de experiência (iniciante, intermediário, avançado)
- [x] Preferências de modalidade (presencial, remoto, híbrido)

### Sistema de Alertas
- [x] Matching automático entre perfil do estudante e programas
- [x] Notificações de novos programas compatíveis
- [x] Histórico de alertas enviados

### Candidaturas
- [x] Sistema de candidatura para programas
- [x] Status de candidatura (pendente, aceito, rejeitado)
- [x] Histórico de candidaturas do estudante

### API Endpoints
- [x] Endpoints públicos (listagem de programas)
- [x] Endpoints protegidos (perfil, candidaturas)
- [x] Endpoints administrativos (gerenciamento de empresas)
- [x] Documentação da API

### Testes
- [x] Testes unitários para procedures principais
- [x] Testes de integração do sistema de matching
- [x] Validação de schemas com Zod
