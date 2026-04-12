import { useToast } from "@/hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@/components/ui/toast";
import { Check, AlertTriangle, XCircle, Info } from "lucide-react";

export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        let Icon = Info;
        let iconColor = "text-blue-500";
        let iconBg = "bg-blue-500/10";
        let titleColor = "text-white";

        if (props.variant === 'success') {
          Icon = Check;
          iconColor = "text-emerald-500";
          iconBg = "bg-emerald-500/10";
          titleColor = "text-emerald-500";
        } else if (props.variant === 'warning') {
          Icon = AlertTriangle;
          iconColor = "text-amber-500";
          iconBg = "bg-amber-500/10";
          titleColor = "text-amber-500";
        } else if (props.variant === 'destructive') {
          Icon = XCircle;
          iconColor = "text-red-500";
          iconBg = "bg-red-500/10";
          titleColor = "text-red-500";
        } else {
          // Default / Info
          Icon = Info;
          iconColor = "text-white";
          iconBg = "bg-white/10";
          titleColor = "text-white";
        }

        return (
          <Toast key={id} {...props}>
            <div className="flex w-full gap-4">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBg}`}>
                <Icon className={`h-5 w-5 ${iconColor}`} />
              </div>
              <div className="grid gap-1 py-0.5">
                {title && <ToastTitle className={`text-sm font-semibold ${titleColor}`}>{title}</ToastTitle>}
                {description && <ToastDescription className="text-sm text-gray-400">{description}</ToastDescription>}
              </div>
            </div>
            {action}
            <ToastClose className="text-gray-500 hover:text-white" />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
