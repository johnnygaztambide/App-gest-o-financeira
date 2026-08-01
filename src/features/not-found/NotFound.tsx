import { useLocation, useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";
import { Home, ArrowLeft, Wallet, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="text-center max-w-md">
        {/* Inline SVG illustration */}
        <svg className="w-48 h-48 mx-auto mb-8 text-muted-foreground/30" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth="2" strokeDasharray="8 6" />
          <text x="100" y="88" textAnchor="middle" className="fill-foreground" fontSize="48" fontWeight="bold" fontFamily="system-ui">404</text>
          <text x="100" y="118" textAnchor="middle" className="fill-muted-foreground" fontSize="14" fontFamily="system-ui">página não encontrada</text>
          <path d="M60 140 Q100 160 140 140" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>

        <h1 className="text-3xl font-bold font-display mb-2">Oops! Página não encontrada</h1>
        <p className="text-muted-foreground mb-8">
          A página <code className="text-sm bg-muted px-2 py-0.5 rounded">{location.pathname}</code> não existe ou foi movida.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
          <Button onClick={() => navigate(-1)} variant="outline" className="gap-2 rounded-xl">
            <ArrowLeft className="w-4 h-4" /> Voltar
          </Button>
          <Button asChild className="gap-2 rounded-xl">
            <Link to="/"><Home className="w-4 h-4" /> Dashboard</Link>
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 justify-center">
          <Link to="/transactions" className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
            <ArrowLeftRight className="w-3 h-3" /> Transações
          </Link>
          <span className="text-muted-foreground/30">·</span>
          <Link to="/accounts" className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
            <Wallet className="w-3 h-3" /> Contas
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
