# Cacau Show E-commerce — Plano do Projeto

## 1. Descrição do Projeto
E-commerce de chocolates Cacau Show focado em Páscoa. Loja de conversão direta com funil de vendas: home → carrinho → dados pessoais → endereço → pagamento (Pix). O sistema inclui captura de leads, rastreamento de carrinhos abandonados e painel admin privado para a equipe de vendas.

## 2. Estrutura de Páginas
- `/` — Home / Categoria Páscoa
- `/jogos-infantis` — Categoria Jogos Infantis
- `/jogos-armados` — Categoria Jogos Armados
- `/carrinho` — Carrinho de compras
- `/checkout/dados-pessoais` — Dados do cliente
- `/checkout/endereco` — Endereço de entrega
- `/checkout/pagamento` — Pagamento (Pix)
- `/admin/login` — Login do admin *(a criar)*
- `/admin` — Dashboard admin *(a criar)*

## 3. Funcionalidades Principais
- [x] Listagem de produtos com desconto 65% OFF e frete grátis
- [x] Carrinho com estado global (CartContext + localStorage)
- [x] Fluxo de checkout em 3 etapas (dados → endereço → pagamento)
- [x] Order bump no carrinho
- [x] Menu de categorias no header
- [ ] Captura e persistência de leads no banco de dados
- [ ] Rastreamento de carrinhos abandonados
- [ ] Registro de pedidos no banco
- [ ] Sistema de autenticação admin (JWT via Edge Function)
- [ ] Dashboard admin com lista de leads + filtros
- [ ] Gerador de mensagem de follow-up por lead

## 4. Modelo de Dados (Supabase / PostgreSQL)

### Tabela: users_leads
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Chave primária |
| nome | text | Nome do cliente |
| email | text | E-mail |
| telefone | text | Telefone |
| created_at | timestamptz | Data de criação |
| updated_at | timestamptz | Última atualização |

### Tabela: carts
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Chave primária |
| user_id | uuid | FK → users_leads.id |
| status | text | active / abandoned / converted |
| created_at | timestamptz | Data de criação |
| updated_at | timestamptz | Última atualização |

### Tabela: cart_items
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Chave primária |
| cart_id | uuid | FK → carts.id |
| product_id | integer | ID do produto |
| nome_produto | text | Nome snapshot |
| quantidade | integer | Quantidade |
| preco_unitario | numeric | Preço no momento |

### Tabela: orders
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Chave primária |
| user_id | uuid | FK → users_leads.id |
| cart_id | uuid | FK → carts.id |
| total | numeric | Valor total |
| status | text | pending / completed / canceled |
| endereco | jsonb | Endereço de entrega |
| created_at | timestamptz | Data de criação |

### Tabela: admin_users
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | Chave primária |
| email | text | E-mail único |
| password_hash | text | Hash bcrypt |
| created_at | timestamptz | Data de criação |

## 5. Plano de Integrações Backend

### Supabase
- **Banco de dados**: PostgreSQL com RLS (Row Level Security)
- **Edge Functions**: 
  - `admin-login` — autenticação JWT do admin
  - `save-lead` — salvar lead ao iniciar checkout
  - `save-order` — registrar pedido finalizado
  - `admin-get-leads` — buscar leads (protegido por JWT)

## 6. Plano de Desenvolvimento

### Fase 1 (concluída) — Loja e Funil de Vendas
- Meta: Loja funcional com produtos, carrinho e checkout
- Entregável: Home, carrinho, checkout completo, header com menu

### Fase 2 (atual) — Backend e Captura de Leads
- Meta: Persistir dados de clientes e pedidos no banco
- Entregável: Tabelas criadas, Edge Functions de captura, integração nos formulários de checkout

### Fase 3 — Painel Admin
- Meta: Dashboard privado para visualizar e gerenciar leads
- Entregável: Página de login admin, dashboard com lista de leads, filtros, gerador de mensagem de follow-up
