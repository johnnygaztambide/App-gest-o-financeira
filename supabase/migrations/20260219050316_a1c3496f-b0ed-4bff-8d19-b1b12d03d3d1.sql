
-- Criar tabela family_groups sem referência a family_members
CREATE TABLE IF NOT EXISTS public.family_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.family_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages family group" ON public.family_groups FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- Criar tabela family_members
CREATE TABLE IF NOT EXISTS public.family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.family_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'viewer',
  joined_at timestamp with time zone,
  share_transactions boolean NOT NULL DEFAULT false,
  share_accounts boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members manage own membership" ON public.family_members FOR ALL USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.family_groups fg WHERE fg.id = group_id AND fg.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.family_groups fg WHERE fg.id = group_id AND fg.owner_id = auth.uid()));

-- Agora adicionar a policy que referencia family_members na family_groups
CREATE POLICY "Members can view family group" ON public.family_groups FOR SELECT USING (EXISTS (SELECT 1 FROM public.family_members fm WHERE fm.group_id = id AND fm.user_id = auth.uid()));
