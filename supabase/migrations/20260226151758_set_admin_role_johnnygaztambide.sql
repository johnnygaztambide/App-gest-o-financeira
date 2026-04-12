
-- Atribuir role 'admin' ao usuário johnnygaztambide@gmail.com
-- Esta migration garante que o primeiro administrador da plataforma tenha acesso ao painel

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'johnnygaztambide@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;
