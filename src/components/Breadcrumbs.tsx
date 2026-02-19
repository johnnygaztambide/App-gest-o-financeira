import { useLocation, Link } from "react-router-dom";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const routeLabels: Record<string, string> = {
  "/": "Dashboard",
  "/accounts": "Contas",
  "/cards": "Cartões",
  "/transactions": "Transações",
  "/budgets": "Orçamentos",
  "/goals": "Metas",
  "/stats": "Estatísticas",
  "/spending-plan": "Planejamento",
  "/rules": "Regras",
  "/month-closeout": "Fechamento",
  "/watchlists": "Watchlists",
  "/settings": "Configurações",
  "/profile": "Perfil",
};

export const Breadcrumbs = () => {
  const { pathname } = useLocation();

  if (pathname === "/") return null;

  const label = routeLabels[pathname] || pathname.replace("/", "");

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/" className="text-xs">Dashboard</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage className="text-xs">{label}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
};
