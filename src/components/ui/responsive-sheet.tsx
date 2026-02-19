import * as React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/use-mobile';

interface ResponsiveSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    subtitle?: string;
    children: React.ReactNode;
    /** Max width for the desktop Dialog (default: max-w-lg) */
    maxWidth?: string;
    /** Max height for the mobile Sheet (default: max-h-[85vh]) */
    maxHeight?: string;
}

/**
 * A responsive wrapper that renders as a bottom Sheet on mobile and a centered Dialog on desktop.
 * Consolidates the platform-wide pattern into a single reusable component.
 */
export const ResponsiveSheet = ({
    open,
    onOpenChange,
    title,
    subtitle,
    children,
    maxWidth = 'max-w-lg',
    maxHeight = 'max-h-[85vh]',
}: ResponsiveSheetProps) => {
    const isMobile = useIsMobile();

    if (isMobile) {
        return (
            <Sheet open={open} onOpenChange={onOpenChange}>
                <SheetContent side="bottom" className={`rounded-t-3xl bg-card border-border ${maxHeight} overflow-y-auto pb-8`}>
                    <SheetHeader className="pb-4">
                        <SheetTitle className="font-display text-lg">{title}</SheetTitle>
                        {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
                    </SheetHeader>
                    {children}
                </SheetContent>
            </Sheet>
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={`${maxWidth} rounded-2xl bg-card border-border max-h-[85vh] overflow-y-auto p-6`}>
                <DialogHeader className="pb-2">
                    <DialogTitle className="font-display text-lg">{title}</DialogTitle>
                    {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
                </DialogHeader>
                {children}
            </DialogContent>
        </Dialog>
    );
};
