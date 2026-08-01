-- ═══════════════════════════════════════════════════════════════════════
-- FIX DEFINITIVO: Registar tabelas na subscrição do Supabase Realtime
-- ═══════════════════════════════════════════════════════════════════════

-- claims_role é GENERATED ALWAYS a partir de claims JSON
-- O Supabase espera claims com key "role" para gerar o regrole
INSERT INTO realtime.subscription (subscription_id, entity, claims)
SELECT gen_random_uuid(), 'public.transactions'::regclass, '{"role": "authenticated"}'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM realtime.subscription WHERE entity = 'public.transactions'::regclass
);

INSERT INTO realtime.subscription (subscription_id, entity, claims)
SELECT gen_random_uuid(), 'public.accounts'::regclass, '{"role": "authenticated"}'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM realtime.subscription WHERE entity = 'public.accounts'::regclass
);

INSERT INTO realtime.subscription (subscription_id, entity, claims)
SELECT gen_random_uuid(), 'public.goals'::regclass, '{"role": "authenticated"}'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM realtime.subscription WHERE entity = 'public.goals'::regclass
);