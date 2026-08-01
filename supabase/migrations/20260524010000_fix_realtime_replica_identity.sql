-- Garantir que Supabase Realtime funciona para a tabela transactions
-- 
-- REPLICA IDENTITY FULL é necessário para que o Realtime envie
-- o registro OLD + NEW em eventos UPDATE/DELETE, permitindo
-- filtros como user_id=eq.X funcionarem corretamente.
--
-- Sem isso, o frontend não recebe notificações de mudanças
-- feitas pelo MCP/Edge Functions.

-- 1. Garantir que a tabela está na publicação
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'transactions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
  END IF;
END $$;

-- 2. REPLICA IDENTITY FULL — crítico para filtros funcionarem
ALTER TABLE public.transactions REPLICA IDENTITY FULL;

-- 3. Tambem habilitar para transacoes de metas (se existir)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'goals') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime' 
      AND schemaname = 'public' 
      AND tablename = 'goals'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.goals;
    END IF;
    ALTER TABLE public.goals REPLICA IDENTITY FULL;
  END IF;
END $$;

-- 4. E para contas (o saldo muda com transacoes)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'accounts') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime' 
      AND schemaname = 'public' 
      AND tablename = 'accounts'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.accounts;
    END IF;
    ALTER TABLE public.accounts REPLICA IDENTITY FULL;
  END IF;
END $$;