import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert } from 'lucide-react';

const HoneypotTrap = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Log the bot detection internally (could send to backend/analytics)
    console.warn(`[SECURITY] Bot trapped at ${window.location.pathname}`);
    
    // Simulate a fake loading state then "ban" them by redirecting in a loop 
    // or just showing a fake 403.
    const timer = setTimeout(() => {
      // Keep them trapped here, but you could redirect to blackhole
    }, 2000);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-card rounded-2xl p-8 border border-border shadow-2xl text-center space-y-6"
      >
        <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-10 h-10 text-destructive" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
          <p className="text-muted-foreground text-sm">
            Your connection has been logged and flagged due to suspicious activity.
            Attempting to access restricted administrative zones is prohibited.
          </p>
        </div>

        <div className="text-xs text-muted-foreground font-mono bg-muted/50 p-3 rounded-lg text-left">
          <p>IP: [LOGGED]</p>
          <p>TIMESTAMP: {new Date().toISOString()}</p>
          <p>VIOLATION: HONEYPOT_TRIGGERED</p>
        </div>
      </motion.div>
    </div>
  );
};

export default HoneypotTrap;
