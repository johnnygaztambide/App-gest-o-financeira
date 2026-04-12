-- 1. Criar enum de permissões para garantir consistência
DO $$ BEGIN
    CREATE TYPE admin_permission AS ENUM (
        'view_metrics',      -- Ver dashboards e KPIs financeiros
        'manage_users',      -- Promover/Remover admins, bloquear usuários
        'view_audit',        -- Ver logs de auditoria
        'manage_platform',   -- Alterar configurações globais (se houver)
        'support_access'     -- Acesso limitado para suporte técnico
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Criar tabela de cargos (Roles)
CREATE TABLE IF NOT EXISTS public.admin_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text UNIQUE NOT NULL, -- 'Moderator', 'Analyst', 'Support', 'Owner'
    description text,
    permissions admin_permission[] NOT NULL DEFAULT '{}',
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- 3. Inserir cargos padrão
INSERT INTO public.admin_roles (name, description, permissions)
VALUES 
    ('Owner', 'Acesso total ao sistema', '{view_metrics, manage_users, view_audit, manage_platform, support_access}'),
    ('Moderator', 'Gestão de usuários e auditoria', '{manage_users, view_audit, support_access}'),
    ('Analyst', 'Focado em métricas e dados', '{view_metrics, view_audit}'),
    ('Support', 'Acesso para suporte técnico', '{support_access}')
ON CONFLICT (name) DO UPDATE SET permissions = EXCLUDED.permissions;

-- 4. Vincular usuários a cargos (na tabela profiles ou user_roles)
-- Vamos assumir que usaremos a tabela user_roles já existente ou criar uma nova específica de admin se necessário.
-- Para simplicidade e integração com o que já existe, vamos adicionar a coluna role_id na tabela profiles se ela existir ou usar uma tabela de junção.

CREATE TABLE IF NOT EXISTS public.user_admin_roles (
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    role_id uuid REFERENCES public.admin_roles(id),
    PRIMARY KEY (user_id)
);

-- 5. Função para verificar permissão
CREATE OR REPLACE FUNCTION has_admin_permission(p_user_id uuid, p_permission admin_permission)
RETURNS boolean AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.user_admin_roles uar
        JOIN public.admin_roles ar ON uar.role_id = ar.id
        WHERE uar.user_id = p_user_id 
        AND p_permission = ANY(ar.permissions)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Garantir que o usuário principal seja Owner
DO $$
DECLARE
    owner_role_id uuid;
    main_user_id uuid;
BEGIN
    SELECT id INTO owner_role_id FROM public.admin_roles WHERE name = 'Owner';
    SELECT id INTO main_user_id FROM auth.users WHERE email = 'johnnygaztambide@gmail.com';
    
    IF main_user_id IS NOT NULL THEN
        INSERT INTO public.user_admin_roles (user_id, role_id)
        VALUES (main_user_id, owner_role_id)
        ON CONFLICT (user_id) DO UPDATE SET role_id = EXCLUDED.role_id;
    END IF;
END $$;
