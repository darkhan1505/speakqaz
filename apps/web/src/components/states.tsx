"use client";
import type { ComponentType, ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  className,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  text?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border bg-card/60 px-6 py-10 text-center",
        className,
      )}
    >
      {Icon && (
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <div className="space-y-1">
        <p className="font-medium text-foreground">{title}</p>
        {text && <p className="mx-auto max-w-xs text-sm text-muted-foreground">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ onRetry, className, message }: { onRetry?: () => void; className?: string; message?: string }) {
  const { t } = useI18n();
  return (
    <div role="alert">
      <EmptyState
        icon={AlertTriangle}
        title={t("common.errorTitle")}
        text={message || t("common.errorText")}
        className={className}
        action={
          onRetry && (
            <Button onClick={onRetry} variant="outline" className="rounded-full">
              {t("common.retry")}
            </Button>
          )
        }
      />
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground" role="status">
      <Loader2 className="h-4 w-4 animate-spin text-primary" />
      {label ?? t("common.loading")}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton rounded-3xl", className)} />;
}
