
-- Item 7: Favoritar contas
ALTER TABLE public.accounts ADD COLUMN is_favorite boolean NOT NULL DEFAULT false;

-- Item 8: Modo compacto
ALTER TABLE public.profiles ADD COLUMN compact_mode boolean NOT NULL DEFAULT false;
