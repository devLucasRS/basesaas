# 📋 Documentação Completa - Base SaaS Multi-Tenant

## 📖 Índice

1. [Visão Geral](#-visão-geral)
2. [Arquitetura do Sistema](#-arquitetura-do-sistema)
3. [Estrutura do Projeto](#-estrutura-do-projeto)
4. [Banco de Dados](#-banco-de-dados)
5. [Sistema de Autenticação](#-sistema-de-autenticação)
6. [Sistema de Permissões](#-sistema-de-permissões)
7. [API Backend](#-api-backend)
8. [Frontend React](#-frontend-react)
9. [Configuração e Deploy](#-configuração-e-deploy)
10. [Segurança](#-segurança)
11. [Desenvolvimento](#-desenvolvimento)
12. [Troubleshooting](#-troubleshooting)

---

## 🎯 Visão Geral

Esta é uma base completa de aplicação SaaS (Software as a Service) multi-tenant desenvolvida com **React** no frontend e **Node.js** no backend, utilizando **PostgreSQL** como banco de dados. A aplicação implementa um sistema robusto de autenticação, autorização e gerenciamento de permissões granulares.

### ✨ Características Principais

- **Multi-tenant**: Suporte a múltiplas organizações (tenants) com isolamento de dados
- **Autenticação JWT**: Sistema seguro de login com tokens JWT
- **Sistema de Permissões Granular**: Controle de acesso baseado em recursos e ações
- **Interface Moderna**: UI responsiva com Material-UI
- **Arquitetura Escalável**: Separação clara entre frontend e backend
- **Segurança Robusta**: Validação de dados, hash de senhas, controle de sessões

---

## 🏗️ Arquitetura do Sistema

### Diagrama de Arquitetura

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (React)       │◄──►│   (Node.js)     │◄──►│   (PostgreSQL)  │
│   Port: 3000    │    │   Port: 9999    │    │   Port: 5432    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
    ┌────▼────┐            ┌─────▼─────┐           ┌─────▼─────┐
    │ Material│            │ JWT Auth  │           │ Tenants   │
    │   UI    │            │ Middleware│           │ Users     │
    └─────────┘            └───────────┘           │ Sessions  │
                                                   │ Permissions│
                                                   └───────────┘
```

### Componentes Principais

1. **Frontend (React)**
   - Interface de usuário responsiva
   - Gerenciamento de estado com Context API
   - Roteamento protegido
   - Integração com API via Axios

2. **Backend (Node.js)**
   - API REST com servidor HTTP nativo
   - Middleware de autenticação e autorização
   - Sistema de permissões granular
   - Validação e sanitização de dados

3. **Banco de Dados (PostgreSQL)**
   - Schema multi-tenant
   - Índices otimizados
   - Sistema de migrações
   - Controle de sessões

---

## 📁 Estrutura do Projeto

```
SAAS/
├── frontend/                    # Aplicação React
│   ├── public/                 # Arquivos estáticos
│   │   ├── index.html
│   │   └── manifest.json
│   ├── src/                    # Código fonte React
│   │   ├── components/         # Componentes React
│   │   │   ├── auth/          # Componentes de autenticação
│   │   │   ├── dashboard/     # Componentes do dashboard
│   │   │   ├── layout/        # Layout principal
│   │   │   ├── permissions/   # Gerenciamento de permissões
│   │   │   └── users/         # Gerenciamento de usuários
│   │   ├── contexts/          # Contextos React
│   │   │   ├── AuthContext.js
│   │   │   ├── NotificationContext.js
│   │   │   └── PermissionContext.js
│   │   ├── services/          # Serviços de API
│   │   │   ├── authService.js
│   │   │   ├── permissionService.js
│   │   │   └── userService.js
│   │   ├── config/            # Configurações
│   │   │   └── api.js
│   │   ├── pages/             # Páginas
│   │   │   ├── NotFound.js
│   │   │   └── Unauthorized.js
│   │   ├── App.js             # Componente principal
│   │   └── index.js           # Ponto de entrada
│   ├── package.json           # Dependências do frontend
│   └── env.example            # Variáveis de ambiente
├── backend/                   # Aplicação Node.js
│   ├── database/              # Configuração do banco
│   │   ├── config.js          # Configuração da conexão
│   │   ├── init.js            # Inicialização do banco
│   │   ├── migrate.js         # Sistema de migrações
│   │   ├── schema.sql         # Schema principal
│   │   └── migrations/        # Arquivos de migração
│   │       ├── 001_add_first_login_field.sql
│   │       └── 002_create_permissions_system.sql
│   ├── middleware/            # Middlewares
│   │   ├── auth.js            # Autenticação JWT
│   │   └── permissions.js     # Controle de permissões
│   ├── routes/                # Rotas da API
│   │   ├── auth.js            # Rotas de autenticação
│   │   ├── user.js            # Rotas de usuários
│   │   └── permissions.js     # Rotas de permissões
│   ├── utils/                 # Utilitários
│   │   └── response.js        # Helpers de resposta
│   ├── server.js              # Servidor principal
│   ├── package.json           # Dependências do backend
│   └── env.example            # Variáveis de ambiente
└── README.md                  # Documentação principal
```

---

## 🗄️ Banco de Dados

### Schema Principal

#### Tabela `tenants`
```sql
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);
```

#### Tabela `users`
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('super_admin', 'admin', 'manager', 'user')),
    is_active BOOLEAN DEFAULT true,
    is_first_login BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, email)
);
```

#### Tabela `sessions`
```sql
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);
```

#### Tabela `permissions`
```sql
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    resource VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Tabela `role_permissions`
```sql
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role VARCHAR(50) NOT NULL,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(role, permission_id)
);
```

### Índices de Performance

```sql
-- Índices para otimização
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_permissions_resource ON permissions(resource);
CREATE INDEX idx_permissions_action ON permissions(action);
CREATE INDEX idx_role_permissions_role ON role_permissions(role);
CREATE INDEX idx_role_permissions_permission ON role_permissions(permission_id);
```

### Sistema de Migrações

O sistema inclui um mecanismo de migrações para evolução do schema:

- **001_add_first_login_field.sql**: Adiciona campo de primeiro login
- **002_create_permissions_system.sql**: Cria sistema completo de permissões

---

## 🔐 Sistema de Autenticação

### Fluxo de Autenticação

1. **Login**: Usuário fornece email e senha
2. **Validação**: Verificação das credenciais no banco
3. **Token JWT**: Geração de token com informações do usuário
4. **Sessão**: Armazenamento da sessão no banco de dados
5. **Resposta**: Retorno do token e dados do usuário

### Estrutura do Token JWT

```javascript
{
  userId: "uuid-do-usuário",
  email: "usuario@exemplo.com",
  role: "admin",
  tenantId: "uuid-do-tenant"
}
```

### Middleware de Autenticação

```javascript
// Verificação do token JWT
async function authenticateToken(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  
  // Verificar JWT
  const decoded = jwt.verify(token, JWT_SECRET);
  
  // Verificar sessão ativa no banco
  const session = await pool.query(
    'SELECT * FROM sessions WHERE token = $1 AND is_active = true',
    [token]
  );
  
  if (session.rows.length === 0) {
    return res.status(401).json({ error: 'Invalid session' });
  }
  
  req.user = decoded;
  next();
}
```

### Controle de Sessões

- **Criação**: Nova sessão a cada login
- **Validação**: Verificação de sessão ativa em cada requisição
- **Expiração**: Controle de tempo de vida das sessões
- **Logout**: Desativação da sessão atual

---

## 🛡️ Sistema de Permissões

### Estrutura de Permissões

O sistema utiliza um modelo de permissões baseado em **recursos** e **ações**:

- **Recursos**: `dashboard`, `users`, `tenants`, `settings`, `permissions`
- **Ações**: `read`, `create`, `update`, `delete`

### Níveis de Acesso

#### Super Admin
- Acesso total ao sistema
- Gerenciamento de tenants
- Criação de permissões
- Todas as permissões concedidas por padrão

#### Admin
- Gerenciamento de usuários do seu tenant
- Acesso ao dashboard
- Configurações do tenant
- **NÃO** pode gerenciar outros tenants

#### Manager
- Visualização de usuários
- Criação de usuários
- Edição de usuários
- Acesso limitado ao dashboard

#### User
- Acesso básico ao dashboard
- Visualização de informações pessoais
- **NÃO** pode gerenciar outros usuários

### Permissões Padrão

```sql
-- Dashboard
('dashboard.view', 'View dashboard', 'dashboard', 'read'),
('dashboard.analytics', 'View analytics', 'dashboard', 'read'),

-- Usuários
('users.view', 'View users list', 'users', 'read'),
('users.create', 'Create new users', 'users', 'create'),
('users.update', 'Update user information', 'users', 'update'),
('users.delete', 'Delete users', 'users', 'delete'),

-- Tenants (apenas super_admin)
('tenants.view', 'View tenants list', 'tenants', 'read'),
('tenants.create', 'Create new tenants', 'tenants', 'create'),
('tenants.update', 'Update tenant information', 'tenants', 'update'),
('tenants.delete', 'Delete tenants', 'tenants', 'delete'),

-- Configurações
('settings.view', 'View system settings', 'settings', 'read'),
('settings.update', 'Update system settings', 'settings', 'update'),

-- Permissões
('permissions.view', 'View permissions', 'permissions', 'read'),
('permissions.manage', 'Manage role permissions', 'permissions', 'update')
```

### Middleware de Permissões

```javascript
function requirePermission(resource, action) {
  return (req, res, next) => {
    // Verificar se usuário tem permissão específica
    const hasPermission = checkUserPermission(req.user, resource, action);
    
    if (!hasPermission) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        required: { resource, action }
      });
    }
    
    next();
  };
}
```

---

## 🔌 API Backend

### Endpoints de Autenticação

#### POST `/register`
Cria novo tenant e usuário administrador.

**Request:**
```json
{
  "tenantName": "Empresa ABC",
  "adminEmail": "admin@empresa.com",
  "adminPassword": "senha123",
  "adminFirstName": "João",
  "adminLastName": "Silva"
}
```

**Response:**
```json
{
  "message": "Tenant and admin user created successfully",
  "user": {
    "id": "uuid",
    "email": "admin@empresa.com",
    "firstName": "João",
    "lastName": "Silva",
    "role": "admin",
    "tenantId": "uuid",
    "tenantName": "Empresa ABC",
    "isFirstLogin": true
  },
  "token": "jwt-token",
  "expiresIn": "24h"
}
```

#### POST `/login`
Autentica usuário existente.

**Request:**
```json
{
  "email": "usuario@exemplo.com",
  "password": "senha123"
}
```

#### POST `/logout`
Desativa sessão do usuário.

#### POST `/change-password`
Altera senha (obrigatório no primeiro login).

**Request:**
```json
{
  "currentPassword": "senha-atual",
  "newPassword": "nova-senha"
}
```

### Endpoints de Usuários

#### GET `/users`
Lista usuários (requer role admin/manager).

#### POST `/users`
Cria novo usuário (requer role admin/manager).

#### GET `/users/:id`
Obtém usuário específico (requer role admin/manager).

#### PUT `/users/:id`
Atualiza usuário (requer role admin/manager).

#### DELETE `/users/:id`
Remove usuário (requer role admin/manager).

#### PUT `/users/:id/password`
Altera senha de usuário (requer role admin/manager).

### Endpoints de Permissões

#### GET `/permissions`
Lista todas as permissões (requer permissão permissions:read).

#### GET `/role-permissions?role=admin`
Lista permissões de um papel específico.

#### PUT `/role-permissions`
Atualiza permissões de um papel (requer permissão permissions:update).

#### GET `/user-permissions`
Lista permissões efetivas do usuário atual.

#### POST `/permissions`
Cria nova permissão (requer role super_admin).

### Endpoints de Tenants

#### GET `/tenants`
Lista todos os tenants (requer role super_admin).

### Endpoint de Saúde

#### GET `/health`
Verificação de saúde da API.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600
}
```

---

## ⚛️ Frontend React

### Estrutura de Componentes

#### Contextos

**AuthContext**
- Gerenciamento de estado de autenticação
- Funções de login, logout, registro
- Verificação de roles e permissões
- Persistência de dados do usuário

**PermissionContext**
- Carregamento de permissões do usuário
- Verificação de permissões específicas
- Helpers para permissões comuns

**NotificationContext**
- Sistema de notificações toast
- Feedback visual para ações do usuário

#### Componentes Principais

**Layout**
- Barra de navegação
- Menu lateral responsivo
- Área de conteúdo principal

**Dashboard**
- Visão geral do sistema
- Informações do usuário
- Estatísticas e métricas
- Tabelas de usuários/tenants

**Autenticação**
- Formulário de login
- Formulário de registro
- Modal de mudança de senha
- Rota protegida

**Gerenciamento de Usuários**
- Tabela de usuários com DataGrid
- Formulários de criação/edição
- Ações de ativação/desativação

**Permissões**
- Interface para gerenciar permissões por papel
- Visualização em acordeão por recurso
- Controles de toggle para cada permissão

### Roteamento

```javascript
// Rotas públicas
<Route path="/login" element={<Login />} />
<Route path="/register" element={<Register />} />

// Rotas protegidas
<Route path="/dashboard" element={
  <ProtectedRoute>
    <Layout><Dashboard /></Layout>
  </ProtectedRoute>
} />

// Redirecionamentos
<Route path="/" element={<Navigate to="/dashboard" replace />} />
<Route path="*" element={<Navigate to="/404" replace />} />
```

### Serviços de API

**authService.js**
- Métodos de autenticação
- Gerenciamento de tokens
- Persistência de dados

**userService.js**
- CRUD de usuários
- Operações de ativação/desativação

**permissionService.js**
- Gerenciamento de permissões
- Atualização de permissões por papel

### Configuração da API

```javascript
// Configuração do Axios
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:9999',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para adicionar token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

---

## ⚙️ Configuração e Deploy

### Variáveis de Ambiente

#### Backend (.env)
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=saas_db
DB_USER=postgres
DB_PASSWORD=senha123

# JWT
JWT_SECRET=sua-chave-secreta-super-segura
JWT_EXPIRES_IN=24h

# Server
PORT=9999
NODE_ENV=development
```

#### Frontend (.env)
```env
# API Configuration
REACT_APP_API_URL=http://localhost:9999

# App Configuration
REACT_APP_NAME=SaaS Platform
REACT_APP_VERSION=1.0.0
```

### Instalação

#### Backend
```bash
cd backend
npm install
cp env.example .env
# Configure as variáveis no .env
npm run migrate
npm start
```

#### Frontend
```bash
cd frontend
npm install
cp env.example .env
# Configure as variáveis no .env
npm start
```

### Scripts Disponíveis

#### Backend
- `npm start`: Inicia o servidor
- `npm run dev`: Inicia com nodemon (desenvolvimento)
- `npm run migrate`: Executa migrações do banco

#### Frontend
- `npm start`: Inicia servidor de desenvolvimento
- `npm run build`: Cria build de produção
- `npm test`: Executa testes
- `npm run eject`: Ejecta configuração do Create React App

### Deploy em Produção

#### Backend
1. Configure variáveis de ambiente de produção
2. Execute migrações: `npm run migrate`
3. Inicie o servidor: `npm start`

#### Frontend
1. Configure `REACT_APP_API_URL` para URL de produção
2. Execute build: `npm run build`
3. Sirva os arquivos estáticos com nginx/apache

---

## 🔒 Segurança

### Medidas de Segurança Implementadas

#### Autenticação
- **JWT Tokens**: Tokens assinados com chave secreta
- **Expiração**: Tokens com tempo de vida limitado
- **Sessões**: Controle de sessões ativas no banco
- **Hash de Senhas**: Bcrypt com salt rounds

#### Autorização
- **Middleware de Autenticação**: Verificação em todas as rotas protegidas
- **Controle de Permissões**: Verificação granular por recurso/ação
- **Isolamento de Dados**: Usuários só acessam dados do seu tenant

#### Validação
- **Sanitização**: Limpeza de dados de entrada
- **Validação de Tipos**: Verificação de tipos de dados
- **Validação de Negócio**: Regras específicas da aplicação

#### CORS
- **Configuração Restritiva**: Apenas origens permitidas
- **Headers Seguros**: Configuração adequada de headers

### Boas Práticas de Segurança

1. **Nunca** commite arquivos `.env`
2. **Use** chaves JWT seguras e únicas
3. **Configure** HTTPS em produção
4. **Monitore** logs de acesso e erros
5. **Mantenha** dependências atualizadas
6. **Implemente** rate limiting
7. **Use** validação de entrada rigorosa

---

## 🚀 Desenvolvimento

### Estrutura de Desenvolvimento

#### Fluxo de Trabalho
1. **Feature Branch**: Crie branch para nova funcionalidade
2. **Desenvolvimento**: Implemente a funcionalidade
3. **Testes**: Teste localmente
4. **Pull Request**: Crie PR para revisão
5. **Merge**: Após aprovação, faça merge

#### Convenções de Código

**JavaScript/React**
- Use camelCase para variáveis e funções
- Use PascalCase para componentes
- Use const/let ao invés de var
- Use arrow functions quando apropriado
- Use template literals para strings

**SQL**
- Use UPPER_CASE para palavras-chave SQL
- Use snake_case para nomes de tabelas/colunas
- Use comentários para documentar queries complexas

**Commits**
- Use mensagens descritivas
- Use prefixos: `feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `test:`, `chore:`

### Adicionando Novas Funcionalidades

#### 1. Nova Tabela no Banco
```sql
-- 1. Crie arquivo de migração
-- database/migrations/003_nova_tabela.sql

-- 2. Implemente a migração
CREATE TABLE nova_tabela (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 2. Nova Rota na API
```javascript
// 1. Adicione rota no server.js
else if (path === '/nova-rota' && method === 'GET') {
  await authenticateToken(req, res, () => {
    novaRotaController.getData(req, res);
  });
}

// 2. Crie controller
// routes/novaRota.js
async function getData(req, res) {
  // Implementação
}
```

#### 3. Novo Componente React
```javascript
// 1. Crie componente
// components/novaFuncionalidade/NovaFuncionalidade.js
import React from 'react';

const NovaFuncionalidade = () => {
  return (
    <div>
      {/* Implementação */}
    </div>
  );
};

export default NovaFuncionalidade;
```

### Debugging

#### Backend
```javascript
// Adicione logs detalhados
console.log('Debug info:', { userId, tenantId, action });

// Use debugger no VS Code
debugger; // Pausa execução
```

#### Frontend
```javascript
// Use React DevTools
// Console do navegador
console.log('State:', state);

// Debugger do navegador
debugger;
```

---

## 🔧 Troubleshooting

### Problemas Comuns

#### 1. Erro de Conexão com Banco
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solução:**
- Verifique se PostgreSQL está rodando
- Confirme credenciais no `.env`
- Teste conexão: `psql -h localhost -U postgres -d saas_db`

#### 2. Token JWT Inválido
```
Error: Invalid token
```

**Solução:**
- Verifique `JWT_SECRET` no backend
- Confirme se token não expirou
- Limpe localStorage/sessionStorage

#### 3. CORS Error
```
Access to fetch at 'http://localhost:9999' from origin 'http://localhost:3000' has been blocked by CORS policy
```

**Solução:**
- Verifique configuração CORS no backend
- Confirme URLs nas variáveis de ambiente

#### 4. Erro de Permissão
```
Error: Insufficient permissions
```

**Solução:**
- Verifique se usuário tem permissão necessária
- Confirme se role está correto
- Verifique configuração de permissões no banco

### Logs e Monitoramento

#### Backend
```javascript
// Adicione logs estruturados
console.log('API Request:', {
  method: req.method,
  path: req.url,
  user: req.user?.id,
  timestamp: new Date().toISOString()
});
```

#### Frontend
```javascript
// Use console.group para logs organizados
console.group('User Action');
console.log('Action:', action);
console.log('Data:', data);
console.groupEnd();
```

### Performance

#### Banco de Dados
- Monitore queries lentas
- Use EXPLAIN ANALYZE para otimizar
- Adicione índices conforme necessário

#### Frontend
- Use React DevTools Profiler
- Monitore bundle size
- Implemente lazy loading para componentes grandes

---

## 📚 Recursos Adicionais

### Documentação das Dependências

#### Backend
- [Node.js](https://nodejs.org/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/)
- [JWT](https://jwt.io/introduction)
- [Bcrypt](https://www.npmjs.com/package/bcryptjs)

#### Frontend
- [React](https://reactjs.org/docs/)
- [Material-UI](https://mui.com/)
- [React Router](https://reactrouter.com/)
- [Axios](https://axios-http.com/docs/intro)

### Links Úteis

- [SaaS Architecture Patterns](https://docs.microsoft.com/en-us/azure/architecture/guide/multitenant/overview)
- [JWT Best Practices](https://auth0.com/blog/a-look-at-the-latest-draft-for-jwt-bcp/)
- [PostgreSQL Performance](https://www.postgresql.org/docs/current/performance-tips.html)
- [React Security](https://reactjs.org/docs/security.html)

---

## 📝 Changelog

### Versão 1.0.0
- ✅ Sistema de autenticação JWT
- ✅ Multi-tenancy com isolamento de dados
- ✅ Sistema de permissões granular
- ✅ Interface React com Material-UI
- ✅ API REST completa
- ✅ Sistema de migrações
- ✅ Controle de sessões
- ✅ Validação e sanitização de dados

---

## 🤝 Contribuição

### Como Contribuir

1. Fork o projeto
2. Crie uma feature branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'feat: adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

### Padrões de Contribuição

- Siga as convenções de código estabelecidas
- Adicione testes para novas funcionalidades
- Documente mudanças na API
- Mantenha compatibilidade com versões anteriores

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

---

## 👥 Suporte

Para suporte e dúvidas:

- 📧 Email: llucasrs@icloud.com
- 📱 Discord: luqs0019
---

**Desenvolvido com ❤️ para facilitar o desenvolvimento de aplicações SaaS multi-tenant.**
