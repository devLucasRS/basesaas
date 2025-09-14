# SaaS Frontend

Frontend do sistema SaaS desenvolvido em React com Material UI.

## Características

- **React 18** com hooks e context API
- **Material UI (MUI)** para componentes visuais
- **React Router** para navegação
- **Axios** para chamadas à API
- **Context API** para gerenciamento de estado de autenticação
- **Responsive design** com layout adaptável

## Configuração

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
# Copie o arquivo de exemplo
cp env.example .env

# Edite o arquivo .env com suas configurações
```

### 3. Configurações do .env

```env
# API Configuration
REACT_APP_API_URL=http://localhost:9999

# App Configuration
REACT_APP_NAME=SaaS Platform
REACT_APP_VERSION=1.0.0
```

### 4. Executar o projeto

```bash
# Desenvolvimento
npm start

# Build para produção
npm run build
```

O frontend será executado na porta 8888 (configurado no package.json).

## Estrutura do Projeto

```
frontend/
├── public/
│   ├── index.html
│   └── manifest.json
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   └── ProtectedRoute.js
│   │   ├── dashboard/
│   │   │   ├── Dashboard.js
│   │   │   ├── UsersTable.js
│   │   │   └── TenantsTable.js
│   │   └── layout/
│   │       └── Layout.js
│   ├── contexts/
│   │   └── AuthContext.js
│   ├── services/
│   │   ├── authService.js
│   │   └── userService.js
│   ├── config/
│   │   └── api.js
│   ├── pages/
│   │   ├── Unauthorized.js
│   │   └── NotFound.js
│   ├── App.js
│   └── index.js
├── package.json
└── README.md
```

## Funcionalidades

### Autenticação

- **Login**: Autenticação com email e senha
- **Registro**: Criação de nova empresa com usuário admin
- **Logout**: Encerramento de sessão
- **Controle de sessão**: Token armazenado em localStorage
- **Redirecionamento automático**: Para login quando não autenticado

### Dashboard

- **Informações do usuário**: Nome, email, role, tenant
- **Controle de permissões**: Baseado no role do usuário
- **Navegação condicional**: Menu baseado nas permissões

### Gerenciamento de Usuários

- **Listagem de usuários**: Com paginação e filtros
- **Filtro por role**: Admin, Manager, User
- **Informações detalhadas**: Status, data de criação, tenant

### Gerenciamento de Tenants (Super Admin)

- **Listagem de tenants**: Com paginação
- **Informações dos tenants**: Nome, domínio, número de usuários
- **Status dos tenants**: Ativo/Inativo

## Controle de Permissões

### Roles e Acessos

1. **super_admin**: 
   - Acesso total ao sistema
   - Pode ver todos os tenants e usuários
   - Menu: Dashboard, Usuários, Tenants

2. **admin**: 
   - Gerencia usuários dentro do seu tenant
   - Menu: Dashboard, Usuários

3. **manager**: 
   - Visualiza usuários dentro do seu tenant
   - Menu: Dashboard, Usuários

4. **user**: 
   - Acesso básico apenas ao dashboard
   - Menu: Dashboard

### Proteção de Rotas

- `ProtectedRoute`: Verifica autenticação
- Controle de roles: Redireciona para `/unauthorized` se não tiver permissão
- Middleware de autenticação: Intercepta chamadas à API

## Componentes Principais

### AuthContext

Gerencia o estado global de autenticação:
- Estado do usuário
- Funções de login/logout/registro
- Verificação de permissões
- Controle de loading

### API Service

- **authService**: Operações de autenticação
- **userService**: Operações de usuários e tenants
- **Interceptors**: Adição automática de token e tratamento de erros

### Layout

- **AppBar**: Barra superior com menu e perfil do usuário
- **Drawer**: Menu lateral com navegação
- **Responsive**: Adapta-se a diferentes tamanhos de tela

## Temas e Estilização

- **Material UI Theme**: Tema personalizado
- **Cores primárias**: Azul (#1976d2) e vermelho (#dc004e)
- **Typography**: Fonte Roboto
- **Responsive**: Design adaptável

## Estados de Carregamento

- **Loading**: Indicadores de carregamento em botões e tabelas
- **Error**: Tratamento de erros com alertas
- **Empty states**: Estados vazios para tabelas

## Navegação

- **React Router**: Roteamento client-side
- **Protected Routes**: Rotas protegidas por autenticação
- **Redirects**: Redirecionamentos automáticos

## Tratamento de Erros

- **API Errors**: Interceptação e tratamento de erros HTTP
- **Auth Errors**: Redirecionamento automático em caso de token inválido
- **Validation Errors**: Validação de formulários

## Próximos Passos

- [ ] Implementar refresh token
- [ ] Adicionar notificações toast
- [ ] Implementar cache de dados
- [ ] Adicionar testes unitários
- [ ] Implementar PWA
- [ ] Adicionar internacionalização
- [ ] Implementar tema escuro
- [ ] Adicionar relatórios e gráficos
