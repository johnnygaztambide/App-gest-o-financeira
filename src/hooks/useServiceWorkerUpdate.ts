import { useEffect } from 'react';
import { toast } from 'sonner';

export function useServiceWorkerUpdate() {
    useEffect(() => {
        if (!('serviceWorker' in navigator)) return;

        const registerServiceWorker = async () => {
            try {
                const registration = await navigator.serviceWorker.getRegistration();

                if (!registration) return;

                // Check for updates periodically
                const checkUpdate = () => {
                    registration.update();
                };

                const interval = setInterval(checkUpdate, 1000 * 60 * 60); // Check every hour

                const onUpdateFound = () => {
                    const newWorker = registration.installing;
                    if (newWorker) {
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                // New update available!
                                toast.info('Nova versão disponível', {
                                    description: 'Atualize para aproveitar as melhorias mais recentes.',
                                    duration: Infinity,
                                    action: {
                                        label: 'Atualizar Agora',
                                        onClick: () => {
                                            newWorker.postMessage({ type: 'SKIP_WAITING' });
                                            window.location.reload();
                                        },
                                    },
                                });
                            }
                        });
                    }
                };

                registration.addEventListener('updatefound', onUpdateFound);

                return () => {
                    clearInterval(interval);
                    registration.removeEventListener('updatefound', onUpdateFound);
                };
            } catch (error) {
                console.error('Service Worker update check failed:', error);
            }
        };

        registerServiceWorker();
    }, []);
}
