import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

// 15 minutos em milissegundos
const INACTIVITY_TIMEOUT = 15 * 60 * 1000; 

export const useAutoLogout = () => {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const logout = async () => {
    // Apenas desloga se o usuário de fato estiver logado
    if (!session) return;
    
    console.warn("[SECURITY] Session terminated due to inactivity.");
    await supabase.auth.signOut();
    
    toast({
      title: 'Sessão Expirada',
      description: 'Você foi desconectado por inatividade para sua segurança.',
      variant: 'destructive'
    });
    
    navigate('/login', { replace: true });
  };

  const resetTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    // Só arma o timer se houver uma sessão ativa
    if (session) {
      timeoutRef.current = setTimeout(logout, INACTIVITY_TIMEOUT);
    }
  };

  useEffect(() => {
    // Eventos que caracterizam atividade humana
    const events = ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'];

    const handleActivity = () => {
      resetTimer();
    };

    if (session) {
      resetTimer();
      events.forEach(event => window.addEventListener(event, handleActivity));
    }

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      events.forEach(event => window.removeEventListener(event, handleActivity));
    };
  }, [session]); // Re-roda se a sessão mudar (logou ou deslogou)
};
