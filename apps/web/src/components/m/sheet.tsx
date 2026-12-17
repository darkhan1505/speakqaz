"use client";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Bottom sheet constrained to the phone column. */
export function Sheet({
  open,
  onClose,
  children,
  label,
  dismissible = true,
  className,
}: {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  label: string;
  dismissible?: boolean;
  className?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-center lg:items-center">
          <motion.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismissible ? onClose : undefined}
          />
          <div className="pointer-events-none relative flex w-full max-w-[480px] items-end lg:max-w-[520px] lg:items-center">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={label}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className={cn(
                "pointer-events-auto max-h-[85dvh] w-full overflow-y-auto rounded-t-[28px] bg-card px-5 lg:rounded-[28px] lg:px-7 lg:pb-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-lift",
                className,
              )}
            >
              <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-border" aria-hidden="true" />
              {children}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
