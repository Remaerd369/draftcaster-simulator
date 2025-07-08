import { ReactNode, useState, useEffect } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-media-query";
import { createPortal } from "react-dom";

interface MobileTooltipProps {
  children: ReactNode;
  content: ReactNode;
  className?: string;
}

export function MobileTooltip({ children, content, className }: MobileTooltipProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(false);

  // Create backdrop blur effect for desktop
  useEffect(() => {
    if (!isMobile && desktopOpen && typeof document !== 'undefined') {
      const backdrop = document.createElement('div');
      backdrop.className = 'tooltip-backdrop-blur';
      document.body.appendChild(backdrop);

      return () => {
        document.body.removeChild(backdrop);
      };
    }
  }, [desktopOpen, isMobile]);

  if (isMobile) {
    return (
      <TooltipProvider>
        <Tooltip open={open} onOpenChange={setOpen}>
          <TooltipTrigger asChild onClick={() => setOpen(!open)}>
            {children}
          </TooltipTrigger>
          <TooltipContent className={className}>
            {content}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip open={desktopOpen} onOpenChange={setDesktopOpen}>
        <TooltipTrigger asChild>
          {children}
        </TooltipTrigger>
        <TooltipContent className={className}>
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}