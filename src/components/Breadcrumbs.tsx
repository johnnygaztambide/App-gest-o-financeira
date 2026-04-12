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
  "/reserves": "Reservas",
  "/events": "Eventos",
  "/calendar": "Calendário",
  "/habits": "Hábitos",
  "/journal": "Diário",
  "/debts": "Dívidas",
  "/subscriptions": "Assinaturas",
  "/recurring": "Recorrentes",
  "/automations": "Automações",
  "/alerts": "Alertas",
  "/split": "Divisão de Gastos",
  "/calculator": "Calculadora",
  "/simulator": "Simuladores",
  "/comparison": "Comparativo",
  "/cashflow": "Fluxo de Caixa",
  "/net-worth": "Patrimônio",
  "/vault": "Cofre",
  "/monthly-digest": "Relatório Mensal",
  "/spending-plan": "Planejamento",
  "/rules": "Regras",
  "/month-closeout": "Fechamento",
  "/watchlists": "Watchlists",
  "/settings": "Configurações",
  "/profile": "Perfil",
  "/admin": "Admin",
  "/admin/users": "Gestão de Usuários",
  "/admin/metrics": "Métricas",
  "/admin/audit": "Auditoria",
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
