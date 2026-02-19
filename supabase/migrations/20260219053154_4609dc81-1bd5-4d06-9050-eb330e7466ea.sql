INSERT INTO public.user_roles (user_id, role) 
VALUES ('2d0961f6-fd6e-46e9-8b1c-7d9611b733f6', 'admin') 
ON CONFLICT (user_id, role) DO NOTHING;