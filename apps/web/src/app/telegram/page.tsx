'use client';

import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FadeUp, FadeIn, Stagger, StaggerItem, HoverScale, ScaleIn } from '@/components/ui/motion';
import { useT } from '@/i18n';
import { Send, Bell, MousePointerClick, BarChart3, Target } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TelegramPage() {
  const t = useT();

  const FEATURES = [
    { icon: Bell, title: t.telegram.f1Title, desc: t.telegram.f1Desc },
    { icon: MousePointerClick, title: t.telegram.f2Title, desc: t.telegram.f2Desc },
    { icon: BarChart3, title: t.telegram.f3Title, desc: t.telegram.f3Desc },
    { icon: Target, title: t.telegram.f4Title, desc: t.telegram.f4Desc },
  ];

  const COMMANDS = [
    t.telegram.cmd1, t.telegram.cmd2, t.telegram.cmd3,
    t.telegram.cmd4, t.telegram.cmd5, t.telegram.cmd6,
  ];

  const STATS = [
    { val: '2.4K', label: t.telegram.users },
    { val: '180K', label: t.telegram.alerts },
    { val: '45K', label: t.telegram.tradesExecuted },
  ];

  return (
    <MainLayout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-600/8 via-transparent to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-blue-600/6 rounded-full blur-[100px]" />

        <div className="relative mx-auto max-w-4xl px-4 pt-20 pb-14 text-center">
          <FadeUp delay={0.1}>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-sm text-blue-400 mb-8">
              <Send className="h-3.5 w-3.5" />
              {t.telegram.botName}
            </div>
          </FadeUp>

          <FadeUp delay={0.2}>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-100 leading-tight mb-6">
              {t.telegram.title}
            </h1>
          </FadeUp>

          <FadeUp delay={0.3}>
            <p className="mx-auto max-w-2xl text-base text-zinc-400 leading-relaxed mb-8">
              {t.telegram.subtitle}
            </p>
          </FadeUp>

          <ScaleIn delay={0.4}>
            <Button size="lg" className="gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8">
              <Send className="h-4 w-4" />
              {t.telegram.addToTelegram}
            </Button>
          </ScaleIn>

          {/* Stats */}
          <FadeUp delay={0.5}>
            <div className="mt-14 flex items-center justify-center gap-12">
              {STATS.map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-2xl font-bold text-zinc-100">{s.val}</div>
                  <div className="text-xs text-zinc-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </FadeUp>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-4" stagger={0.1}>
          {FEATURES.map(f => (
            <StaggerItem key={f.title}>
              <HoverScale scale={1.02}>
                <div className="rounded-xl border border-surface-3 bg-surface-1 p-6 hover:border-blue-500/30 transition-colors">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                      <f.icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-200">{f.title}</h3>
                  </div>
                  <p className="text-xs text-zinc-500 leading-relaxed">{f.desc}</p>
                </div>
              </HoverScale>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* Commands */}
      <section className="border-y border-surface-3 bg-surface-1/30">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <FadeUp>
            <h2 className="text-xl font-bold text-zinc-100 mb-6 text-center">{t.telegram.commands}</h2>
          </FadeUp>

          <FadeUp delay={0.1}>
            <div className="rounded-xl border border-surface-3 bg-surface-0 overflow-hidden font-mono text-sm">
              {COMMANDS.map((cmd, i) => (
                <div key={i} className={cn(
                  'px-5 py-3 text-zinc-300',
                  i < COMMANDS.length - 1 && 'border-b border-surface-3',
                )}>
                  {cmd}
                </div>
              ))}
            </div>
          </FadeUp>

          <ScaleIn delay={0.3}>
            <div className="text-center mt-8">
              <Button size="lg" className="gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8">
                <Send className="h-4 w-4" />
                {t.telegram.addToTelegram}
              </Button>
            </div>
          </ScaleIn>
        </div>
      </section>
    </MainLayout>
  );
}
