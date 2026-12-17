"use client";

import { useQuery } from "@tanstack/react-query";
import { Award, Printer } from "lucide-react";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { AIDOS_LINES } from "@/lib/aidos";
import { queryKeys, useMe } from "@/lib/session";
import { AidosHead, AidosSay } from "@/components/aidos";
import { Bar, BigButton, SubHeader } from "@/components/m/ui";
import { Skeleton } from "@/components/states";

const ORNAMENT =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56' fill='none' stroke='%230F756D' stroke-opacity='0.09' stroke-width='2' stroke-linecap='round'><path d='M28 8c-9 0-14 6-14 12 0 5 4 8 8 7s4-6 0-7M28 8c9 0 14 6 14 12 0 5-4 8-8 7s-4-6 0-7M28 48c-9 0-14-6-14-12 0-5 4-8 8-7s4 6 0 7M28 48c9 0 14-6 14-12 0-5-4-8-8-7s-4 6 0 7'/></svg>\")";

const MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];

export default function CertificatePage() {
  const { t } = useI18n();
  const me = useMe();
  const lessons = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons });
  if (lessons.isLoading || me.isLoading) return <div className="px-5 pt-20"><Skeleton className="h-96" /></div>;

  const list = lessons.data ?? [];
  const levels = Array.from(new Set(list.map((l) => String(l.level))));
  const stats = levels.map((level) => {
    const items = list.filter((l) => String(l.level) === level);
    const done = items.filter((l) => l.completed).length;
    return { level, total: items.length, done };
  });
  const earned = stats.filter((s) => s.total > 0 && s.done === s.total).at(-1);
  const target = earned ?? stats.find((s) => s.done < s.total) ?? stats[0];
  const now = new Date();
  const date = `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;

  return (
    <div>
      <div className="print:hidden"><SubHeader title="Сертификат" href="/app/results" /></div>
      <div className="space-y-4 px-5 pb-36 pt-5">
        <AidosSay mood={earned ? "proud" : "hi"} line={earned ? AIDOS_LINES.certificate : AIDOS_LINES.certificateLocked} size={88} className="print:hidden" />

        {earned ? (
          <section className="relative overflow-hidden rounded-[28px] border-4 border-accent bg-card p-6 text-center shadow-lift" style={{ backgroundImage: ORNAMENT }}>
            <div className="rounded-[20px] border-2 border-dashed border-primary/40 px-4 py-6">
              <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-primary">SpeakQaz AI</p>
              <Award className="mx-auto mt-2 h-10 w-10 text-accent" strokeWidth={2.2} />
              <h1 className="mt-1 text-[28px] font-black tracking-wide text-ink">СЕРТИФИКАТ</h1>
              <p className="mt-4 text-[14px] font-bold text-muted-foreground">Осы сертификат берілді</p>
              <p className="mt-1 break-words text-[30px] font-black leading-tight">{me.data?.name}</p>
              <p className="mx-auto mt-3 max-w-[260px] text-[16px] font-bold leading-snug">ағылшын тілінің {earned.level} деңгейін сәтті аяқтағаны үшін</p>
              <div className="mt-5 flex items-end justify-between gap-2 text-left">
                <div>
                  <p className="text-[12px] font-bold text-muted-foreground">Күні</p>
                  <p className="text-[14px] font-extrabold">{date}</p>
                </div>
                <div className="text-right">
                  <AidosHead mood="happy" className="ml-auto h-14 w-14" />
                  <p className="text-[12px] font-bold text-muted-foreground">Айдос және SpeakQaz</p>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="card-soft rounded-[28px] p-5">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-primary">{target?.level ?? "A1"}</p>
            <h1 className="mt-1 text-[22px] font-black">{t("m.courseTitle", { level: target?.level ?? "A1" })}</h1>
            <Bar value={target?.total ? (target.done / target.total) * 100 : 0} tone="primary" className="mt-4 h-3" />
            <p className="mt-2 text-[14px] font-bold text-muted-foreground">{target?.done ?? 0} / {target?.total ?? 0} сабақ</p>
          </section>
        )}
      </div>
      {earned && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center lg:pl-64 print:hidden">
          <div className="w-full max-w-[480px] lg:max-w-[820px] bg-gradient-to-t from-background via-background/95 to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
            <BigButton onClick={() => window.print()}><Printer className="h-5 w-5" /> Басып шығару</BigButton>
          </div>
        </div>
      )}
    </div>
  );
}
