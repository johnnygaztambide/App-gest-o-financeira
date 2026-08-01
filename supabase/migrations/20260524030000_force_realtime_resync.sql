-- Forcar re-sync do servidor Realtime: drop + re-add
ALTER PUBLICATION supabase_realtime DROP TABLE public.transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;

ALTER PUBLICATION supabase_realtime DROP TABLE public.accounts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.accounts;

ALTER PUBLICATION supabase_realtime DROP TABLE public.goals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.goals;