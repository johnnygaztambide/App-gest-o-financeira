import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 select-none",
  {
    variants: {
      variant: {
        // Primary — roxo sólido com hover mais claro, sombra sutil
        default:
          "bg-primary text-primary-foreground rounded-lg shadow-sm hover:bg-primary/90 active:scale-[0.98]",

        // Destructivo — vermelho claro no dark
        destructive:
          "bg-destructive/10 text-destructive border border-destructive/30 rounded-lg hover:bg-destructive hover:text-destructive-foreground hover:border-destructive active:scale-[0.98]",

        // Outline — borda definida, fundo transparente
        outline:
          "border border-border bg-transparent text-foreground rounded-lg hover:bg-secondary hover:border-border/80 active:scale-[0.98]",

        // Secondary — fundo muted, usa o card como base
        secondary:
          "bg-secondary text-secondary-foreground border border-border/50 rounded-lg hover:bg-secondary/70 active:scale-[0.98]",

        // Ghost — sem borda, hover suave
        ghost:
          "text-muted-foreground rounded-lg hover:bg-secondary hover:text-foreground active:scale-[0.98]",

        // Link — apenas texto com underline
        link: "text-primary underline-offset-4 hover:underline rounded-sm p-0 h-auto",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-7 px-3 text-xs",
        lg: "h-10 px-6",
        xl: "h-11 px-8 text-base",
        icon: "h-9 w-9",
        "icon-sm": "h-7 w-7",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
