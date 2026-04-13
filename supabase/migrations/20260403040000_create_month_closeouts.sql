-- =============================================
-- FEATURE: Month Closeouts tracking
-- =============================================

CREATE TABLE public.month_closeouts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month int NOT NULL,
  year int NOT NULL,
  score int NOT NULL DEFAULT 0,
  pending_count int NOT NULL DEFAULT 0,
  paid_count int NOT NULL DEFAULT 0,
  balance_adjustment numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.month_closeouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own closeouts" ON public.month_closeouts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_month_closeouts_user_id ON public.month_closeouts(user_id);
CREATE UNIQUE INDEX idx_month_closeouts_user_month_year ON public.month_closeouts(user_id, month, year);
