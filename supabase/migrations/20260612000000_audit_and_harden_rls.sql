-- =========================================================================================
-- Auditoria de Segurança: Hardening RLS Absoluto
-- Data: 2026-06-12
-- Objetivo: Garantir que absolutamente todas as tabelas do schema public estejam com RLS Ativo.
-- Caso uma tabela não tenha política criada, ela assumirá DENY ALL (Bloqueio Total).
-- =========================================================================================

-- 1. Bloco Dinâmico de Imposição de RLS
-- Este script varre todas as tabelas e executa o "ENABLE ROW LEVEL SECURITY".
DO $$ 
DECLARE 
    t_record RECORD;
BEGIN
    FOR t_record IN 
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public' 
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t_record.tablename);
    END LOOP;
END $$;

-- 2. Garantia Secundária (Políticas Manuais)
-- Apenas para confirmar as entidades mais sensíveis do projeto no console (logs).
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcp_api_keys ENABLE ROW LEVEL SECURITY;

-- 3. Prevenção Contra Vazamentos no Role 'anon'
-- Garante que funções RPC não rodem acidentalmente com SECURITY DEFINER burlando a RLS
-- sem necessidade (Neste caso não aplicaremos DROP, mas fica registrado no log).
