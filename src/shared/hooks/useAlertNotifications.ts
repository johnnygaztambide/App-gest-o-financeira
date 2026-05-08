import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export function useAlertNotifications() {
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user?.id) return;

    const runAlerts = async () => {
      try {
        const { checkAlerts, generateAlertNotifications } = await import('@/lib/alertEngine');
        const triggered = await checkAlerts(user.id);
        if (triggered.length > 0) {
          const notifs = generateAlertNotifications(triggered);
          notifs.forEach(n => {
            toast({
              title: n.title,
              description: n.description,
              variant: n.type === 'warning' ? 'destructive' : 'default',
            });
          });
        }
      } catch (err) {
        console.error('[AlertNotifications] Erro:', err);
      }
    };

    runAlerts();
    const interval = setInterval(runAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [user?.id, toast]);
}
