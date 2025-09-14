# Database Migrations

Este diretório contém os scripts de migração do banco de dados.

## Como Funciona

As migrações são executadas automaticamente quando o servidor inicia, mas também podem ser executadas manualmente.

## Estrutura

```
migrations/
├── 001_add_first_login_field.sql    # Adiciona campo is_first_login
├── README.md                        # Este arquivo
└── ...                             # Futuras migrações
```

## Executando Migrações

### Automático
As migrações são executadas automaticamente quando você inicia o servidor:
```bash
npm start
```

### Manual
Para executar migrações manualmente:
```bash
npm run migrate
```

## Criando Nova Migração

1. Crie um novo arquivo SQL na pasta `migrations/`
2. Use o formato: `XXX_descricao_da_migracao.sql`
3. Use números sequenciais (001, 002, 003...)
4. O sistema executará automaticamente na ordem correta

### Exemplo de Migração

```sql
-- Migration: Add new field to users table
-- Date: 2024-01-01
-- Description: Adds phone field to users table

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

COMMENT ON COLUMN users.phone IS 'User phone number';
```

## Controle de Migrações

O sistema mantém um registro das migrações executadas na tabela `migrations`:
- `id`: ID único da migração
- `filename`: Nome do arquivo de migração
- `executed_at`: Data/hora de execução

Isso garante que cada migração seja executada apenas uma vez.

## Rollback

Atualmente não há sistema de rollback automático. Para reverter mudanças:
1. Crie uma nova migração que desfaça a mudança
2. Ou restaure o banco a partir de um backup

## Boas Práticas

- ✅ Sempre use `IF NOT EXISTS` ou `IF EXISTS` para evitar erros
- ✅ Teste as migrações em ambiente de desenvolvimento primeiro
- ✅ Documente o que a migração faz
- ✅ Use transações quando necessário
- ✅ Nunca delete arquivos de migração já executados
