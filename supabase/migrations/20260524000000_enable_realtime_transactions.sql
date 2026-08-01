-- Habilitar Supabase Realtime para a tabela transactions
-- Isto permite que o frontend receba eventos INSERT/UPDATE/DELETE em tempo real
-- mesmo quando a mudança vem de fontes externas (MCP, Edge Functions, etc.)

ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;