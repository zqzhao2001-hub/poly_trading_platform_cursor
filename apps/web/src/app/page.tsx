'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FadeUp, FadeIn, SlideLeft, SlideRight, Stagger, StaggerItem, HoverScale, ScaleIn } from '@/components/ui/motion';
import { formatNumber, formatPercent } from '@/lib/utils';
import { useT } from '@/i18n';
import { api } from '@/lib/api-client';
import type { MarketEvent, ApiResponse, PaginatedResponse } from '@polyhub/types';
import {
  ArrowRight, Zap, Cpu, Target, RefreshCw, BarChart3,
  Clock, CheckCircle2, Newspaper, Copy, Shield, Bot, Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─────────────── Scrolling Ticker ─────────────── */
function FeatureTicker() {
  const t = useT();
  const items = t.home.ticker as string[];
  const repeated = [...items, ...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-surface-3 bg-surface-1/40 py-3">
      <div className="animate-scroll flex gap-8 whitespace-nowrap">
        {repeated.map((item, i) => (
          <span key={i} className="flex items-center gap-2 text-sm text-zinc-500">
            <span className="text-brand-400">•</span> {item}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─────────────── Feature Card (6 大功能) ─────────────── */
function FeatureCard({ icon: Icon, title, desc }: {
  icon: React.ElementType; title: string; desc: string;
}) {
  return (
    <div className="group rounded-xl border border-surface-3 bg-surface-1 p-5 h-full hover:border-brand-500/40 hover:bg-surface-2 transition-all">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600/15 text-brand-400 mb-4 group-hover:bg-brand-600/25 transition-colors">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-zinc-100 mb-1.5">{title}</h3>
      <p className="text-xs text-zinc-500 leading-relaxed line-clamp-3">{desc}</p>
    </div>
  );
}

/* ─────────────── Market Strength Panel ─────────────── */
function MarketStrengthPanel() {
  const t = useT();
  return (
    <div className="rounded-xl border border-surface-3 bg-surface-1 p-5 w-full max-w-md">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-semibold text-zinc-200">{t.home.marketStrength}</h4>
        <span className="text-xs text-red-400">{t.home.noStronger}</span>
      </div>
      <div className="flex rounded-full overflow-hidden h-7 mb-4">
        <div className="bg-green-600 flex items-center justify-center text-xs font-bold text-white" style={{ width: '32%' }}>
          {t.markets.yes}: 32%
        </div>
        <div className="bg-red-600 flex items-center justify-center text-xs font-bold text-white" style={{ width: '68%' }}>
          {t.markets.no}: 69%
        </div>
      </div>
      <div className="flex items-center justify-end mb-3">
        <span className="text-xs text-zinc-500">{t.home.methodology} ⓘ</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-3">
          <h5 className="text-xs font-semibold text-green-400 mb-2">{t.home.yesSummary}</h5>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.cashBalance}:</span><span className="text-zinc-300">$378.7K</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.weightedPnl}:</span><span className="text-zinc-300">$47.4K / $1.29M</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.medianPnl}:</span><span className="text-red-400">-$3.7K / $64.5K</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.profitable}:</span><span className="text-zinc-300">4</span></div>
          </div>
        </div>
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
          <h5 className="text-xs font-semibold text-red-400 mb-2">{t.home.noSummary}</h5>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.cashBalance}:</span><span className="text-zinc-300">$1.35M</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.weightedPnl}:</span><span className="text-zinc-300">$51.0K / $682.1K</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.medianPnl}:</span><span className="text-green-400">$19.3K / $34.1K</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">{t.home.profitable}:</span><span className="text-zinc-300">13</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Copy Feature Card ─────────────── */
function CopyFeatureCard({ icon: Icon, stat, label, title, desc, color }: {
  icon: React.ElementType; stat: string; label: string; title: string; desc: string; color: string;
}) {
  return (
    <div className="rounded-xl border border-surface-3 bg-surface-1 p-5 hover:border-brand-500/30 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', color)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="text-right">
          <div className="text-xl font-bold text-brand-400">{stat}</div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-600">{label}</div>
        </div>
      </div>
      <h3 className="text-sm font-semibold text-zinc-100 mb-2">{title}</h3>
      <p className="text-xs text-zinc-500 leading-relaxed">{desc}</p>
    </div>
  );
}

/* ─────────────── Step Card ─────────────── */
function StepCard({ num, title, desc }: { num: string; title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-surface-3 bg-surface-1 p-6 hover:border-brand-500/30 transition-colors">
      <div className="flex items-start gap-5">
        <span className="text-3xl font-bold text-brand-500/50 shrink-0">{num}</span>
        <div>
          <h4 className="text-base font-semibold text-zinc-100 mb-2">{title}</h4>
          <p className="text-sm text-zinc-500 leading-relaxed">{desc}</p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Live Trade Feed ─────────────── */
const MOCK_LIVE_TRADES = [
  { user: '0xA3f2...8d1c', side: 'buy' as const, amount: 5000, outcome: 'Yes', market: 'Will Bitcoin hit $150k by June 30?', price: 1.4, time: 3 },
  { user: '0x7B21...e4a9', side: 'sell' as const, amount: 12000, outcome: 'No', market: 'Fed decision in April?', price: 99.8, time: 8 },
  { user: '0xD9c4...1f7b', side: 'buy' as const, amount: 800, outcome: 'France', market: '2026 FIFA World Cup Winner', price: 16.0, time: 15 },
  { user: '0x1E88...a3d2', side: 'sell' as const, amount: 25000, outcome: 'Yes', market: 'Will China invade Taiwan by end of 2026?', price: 7.4, time: 22 },
  { user: '0xF5b7...9c0e', side: 'buy' as const, amount: 3200, outcome: 'Oklahoma City Thunder', market: '2026 NBA Champion', price: 52.5, time: 31 },
  { user: '0x82a1...d4f6', side: 'buy' as const, amount: 1500, outcome: 'Yes', market: 'Netanyahu out by June 30?', price: 5.5, time: 45 },
];

function LiveTradeFeed() {
  const t = useT();
  return (
    <div className="rounded-xl border border-surface-3 bg-surface-1 overflow-hidden">
      <div className="divide-y divide-surface-3">
        {MOCK_LIVE_TRADES.map((trade, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/50 transition-colors">
            {/* Pulse dot */}
            <div className={cn('h-2 w-2 rounded-full shrink-0', trade.side === 'buy' ? 'bg-green-400' : 'bg-red-400')} />

            {/* User */}
            <span className="text-xs text-zinc-500 font-mono shrink-0 w-24 truncate">{trade.user}</span>

            {/* Action */}
            <span className={cn('text-xs font-semibold shrink-0', trade.side === 'buy' ? 'text-green-400' : 'text-red-400')}>
              {trade.side === 'buy' ? t.liveFeed.bought : t.liveFeed.sold}
            </span>

            {/* Amount + Outcome */}
            <span className="text-xs text-zinc-300 shrink-0">{formatNumber(trade.amount)}</span>
            <span className="text-xs text-zinc-100 font-medium truncate">{trade.outcome}</span>

            {/* Market */}
            <span className="text-xs text-zinc-500 truncate hidden md:block flex-1">{trade.market}</span>

            {/* Price + Time */}
            <span className="text-xs text-zinc-400 shrink-0 ml-auto">
              {t.detail.amount}: {trade.price}¢
            </span>
            <span className="text-xs text-zinc-600 shrink-0 w-12 text-right">
              {trade.time}{t.liveFeed.secAgo}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────── Mock Traders Data ─────────────── */
const MOCK_TRADERS = [
  { name: 'CryptoWhale', since: 'Jan 2024', pnl: '+$284,500', winRate: '72%', trades: '1,847', copiers: '342' },
  { name: 'PredictorX', since: 'Mar 2024', pnl: '+$156,200', winRate: '68%', trades: '923', copiers: '189' },
  { name: 'AlphaTrader', since: 'Jun 2024', pnl: '+$98,700', winRate: '65%', trades: '2,156', copiers: '127' },
];

/* ─────────────── News Preview Card ─────────────── */
function NewsPreviewCard() {
  const t = useT();
  return (
    <div className="rounded-xl border border-surface-3 bg-surface-1 p-4 max-w-sm">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-bold text-brand-400">@realDonaldTrump</span>
        <span className="text-xs text-zinc-600">· Jul 2</span>
        <Badge variant="info" className="text-[10px] ml-auto">🔗 View Original</Badge>
      </div>
      <p className="text-xs text-zinc-400 leading-relaxed mb-3 line-clamp-5">
        It is my Great Honor to announce that I have just made a Trade Deal with the Socialist Republic of Vietnam after speaking with To Lam...
      </p>
      <div className="border-t border-surface-3 pt-3">
        <div className="text-xs text-zinc-500 mb-2">{t.news.relatedMarkets} (30) · <span className="text-brand-400">21 significant</span></div>
        <div className="rounded-lg border border-surface-3 bg-surface-2 p-2.5">
          <div className="text-xs text-zinc-300 mb-1">Which countries will the U.S. agree to tariff agreements with before August?</div>
          <div className="flex items-center gap-2 text-[10px] text-zinc-500">
            <span>5m: -</span><span>30m: -</span><span>3h: -</span><span>1d: -</span>
          </div>
          <div className="flex gap-2 mt-1.5">
            <span className="flex-1 rounded bg-brand-500/15 px-2 py-0.5 text-center text-[10px] font-bold text-brand-400">
              {t.markets.yes} 0.8¢
            </span>
          </div>
          <div className="text-[10px] text-zinc-600 mt-1">Vol: $20 · Liq: $470</div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════ */
export default function HomePage() {
  const t = useT();
  const [hotEvents, setHotEvents] = useState<MarketEvent[]>([]);

  useEffect(() => {
    api.get<ApiResponse<PaginatedResponse<MarketEvent>>>('/api/v1/markets/events', { limit: 4, sort_by: 'volume_24h' })
      .then(res => { if (res.data?.items) setHotEvents(res.data.items); })
      .catch(() => {});
  }, []);

  const FEATURES = [
    { icon: Newspaper, title: t.features.news, desc: t.features.newsDesc },
    { icon: Copy, title: t.features.copy, desc: t.features.copyDesc },
    { icon: Zap, title: t.features.fast, desc: t.features.fastDesc },
    { icon: Shield, title: t.features.safe, desc: t.features.safeDesc },
    { icon: BarChart3, title: t.features.analytics, desc: t.features.analyticsDesc },
    { icon: Bot, title: t.features.ai, desc: t.features.aiDesc },
  ];

  const COPY_FEATURES = [
    { icon: Zap, stat: t.home.copyF1Stat, label: t.home.copyF1Label, title: t.home.copyF1Title, desc: t.home.copyF1Desc, color: 'bg-brand-500/15 text-brand-400' },
    { icon: Cpu, stat: t.home.copyF2Stat, label: t.home.copyF2Label, title: t.home.copyF2Title, desc: t.home.copyF2Desc, color: 'bg-brand-500/15 text-brand-400' },
    { icon: Target, stat: t.home.copyF3Stat, label: t.home.copyF3Label, title: t.home.copyF3Title, desc: t.home.copyF3Desc, color: 'bg-brand-500/15 text-brand-400' },
    { icon: RefreshCw, stat: t.home.copyF4Stat, label: t.home.copyF4Label, title: t.home.copyF4Title, desc: t.home.copyF4Desc, color: 'bg-brand-500/15 text-brand-400' },
    { icon: BarChart3, stat: t.home.copyF5Stat, label: t.home.copyF5Label, title: t.home.copyF5Title, desc: t.home.copyF5Desc, color: 'bg-brand-500/15 text-brand-400' },
    { icon: Clock, stat: t.home.copyF6Stat, label: t.home.copyF6Label, title: t.home.copyF6Title, desc: t.home.copyF6Desc, color: 'bg-brand-500/15 text-brand-400' },
  ];

  const STATS = [
    { val: t.home.statSpeedVal, label: t.home.statSpeed },
    { val: t.home.statSourcesVal, label: t.home.statSources },
    { val: t.home.statSlippageVal, label: t.home.statSlippage },
    { val: t.home.statOrderTypeVal, label: t.home.statOrderType },
  ];

  return (
    <MainLayout>
      {/* ═══════ 1. HERO ═══════ */}
      <section className="relative overflow-hidden">
        {/* 紫色光晕背景 */}
        <div className="absolute inset-0 bg-gradient-to-b from-brand-600/10 via-transparent to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-brand-600/8 rounded-full blur-[120px]" />

        <div className="relative mx-auto max-w-4xl px-4 pt-20 pb-14 text-center">
          {/* Badge */}
          <FadeUp delay={0.1}>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-sm text-brand-400 mb-8">
              <Zap className="h-3.5 w-3.5" />
              {t.home.badge}
            </div>
          </FadeUp>

          {/* Title */}
          <FadeUp delay={0.2}>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-100 leading-tight">
              {t.home.title1}
              <br />
              <span className="bg-gradient-to-r from-brand-400 to-brand-300 bg-clip-text text-transparent">
                {t.home.title2}
              </span>
            </h1>
          </FadeUp>

          <FadeUp delay={0.3}>
            <p className="mx-auto mt-6 max-w-2xl text-base text-zinc-400 leading-relaxed">
              {t.home.subtitle}
            </p>
          </FadeUp>

          {/* CTA */}
          <FadeUp delay={0.4}>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/markets">
                <Button size="lg" className="gap-2 bg-brand-600 hover:bg-brand-700 text-white px-8">
                  {t.common.startTrading}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/leaderboard">
                <Button size="lg" variant="secondary" className="gap-2 px-8">
                  {t.common.viewLeaderboard}
                </Button>
              </Link>
            </div>
          </FadeUp>

          <FadeIn delay={0.5}>
            <p className="mt-4 text-xs text-zinc-600">{t.common.noSignup}</p>
          </FadeIn>

          {/* Stats */}
          <FadeUp delay={0.6}>
            <div className="mt-14 flex items-center justify-center gap-10 md:gap-16">
              {STATS.map((s) => (
                <div key={s.label} className="text-center">
                  <div className="text-2xl font-bold text-zinc-100">{s.val}</div>
                  <div className="text-xs text-zinc-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ═══════ Ticker ═══════ */}
      <FeatureTicker />

      {/* ═══════ 2. HOT MARKETS — 证明有真实数据 ═══════ */}
      {hotEvents.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <FadeUp>
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-zinc-100">{t.home.hotMarketsTitle}</h2>
                <p className="text-sm text-zinc-500 mt-1">{t.home.hotMarketsSubtitle}</p>
              </div>
              <Link href="/markets" className="text-sm text-brand-400 hover:text-brand-300 flex items-center gap-1">
                {t.common.more} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </FadeUp>
          <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {hotEvents.map((ev) => {
              const cats = t.markets.categories as Record<string, string>;
              const catLabel = cats[ev.category] ?? ev.category;
              return (
                <StaggerItem key={ev.id}>
                  <HoverScale>
                    <Link href={`/market/${ev.id}`}>
                      <Card hover className="h-full">
                        <CardContent className="p-0">
                          <div className="flex items-start gap-3 p-4 pb-2">
                            {ev.image && (
                              <div className="shrink-0 w-10 h-10 rounded-lg overflow-hidden bg-surface-3">
                                <img src={ev.image} alt="" className="w-full h-full object-cover" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <Badge className="text-[10px] mb-1">{catLabel}</Badge>
                              <h4 className="text-xs font-medium text-zinc-200 line-clamp-2">{ev.title}</h4>
                            </div>
                          </div>
                          {ev.markets.length > 0 && (
                            <div className="px-4 pb-2">
                              <div className="flex gap-2">
                                {ev.markets.slice(0, 2).map((m, i) => {
                                  const p = typeof m.price === 'string' ? parseFloat(m.price) : m.price;
                                  return (
                                    <span key={i} className={cn(
                                      'flex-1 rounded px-2 py-1 text-center text-xs font-bold',
                                      m.outcome === 'Yes' || i === 0 ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400',
                                    )}>
                                      {m.outcome === 'Yes' ? t.markets.yes : m.outcome === 'No' ? t.markets.no : m.outcome.slice(0, 12)} {formatPercent(p)}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                          <div className="px-4 py-2 border-t border-surface-3 text-[10px] text-zinc-500">
                            ${formatNumber(ev.volume)} {t.markets.vol}
                            {ev.market_count > 1 && <span> · {ev.market_count} {t.markets.mkts}</span>}
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </HoverScale>
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>
      )}

      {/* ═══════ 3. WHY POLYHUB — 6 大核心功能 ═══════ */}
      <section className="border-y border-surface-3 bg-surface-0">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <FadeUp>
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-zinc-100 mb-2">{t.features.title}</h2>
              <p className="text-sm text-zinc-400">{t.features.subtitle}</p>
            </div>
          </FadeUp>
          <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <StaggerItem key={f.title}>
                <HoverScale>
                  <FeatureCard icon={f.icon} title={f.title} desc={f.desc} />
                </HoverScale>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ═══════ 4. ADVANCED MARKET VIEW ═══════ */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <SlideLeft>
            <div>
              <h2 className="text-2xl font-bold text-zinc-100 mb-4">{t.home.advMarketTitle}</h2>
              <p className="text-sm text-zinc-400 mb-6 leading-relaxed">{t.home.advMarketDesc}</p>
              <ul className="space-y-3">
                {[t.home.advMarketF1, t.home.advMarketF2, t.home.advMarketF3].map((f, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-4.5 w-4.5 text-brand-400 shrink-0 mt-0.5" />
                    <span className="text-sm text-zinc-300">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </SlideLeft>
          <SlideRight>
            <div className="flex justify-center">
              <MarketStrengthPanel />
            </div>
          </SlideRight>
        </div>
      </section>

      {/* ═══════ 5. INTEGRATED NEWS ═══════ */}
      <section className="border-y border-surface-3 bg-surface-0">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <SlideLeft>
              <div>
                <h2 className="text-2xl font-bold text-zinc-100 mb-4">{t.home.newsTitle}</h2>
                <p className="text-sm text-zinc-400 mb-6 leading-relaxed">{t.home.newsDesc}</p>
                <ul className="space-y-3">
                {[t.home.newsF1, t.home.newsF2, t.home.newsF3].map((f, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-4.5 w-4.5 text-brand-400 shrink-0 mt-0.5" />
                    <span className="text-sm text-zinc-300">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            </SlideLeft>
            <SlideRight>
              <div className="flex justify-center">
                <NewsPreviewCard />
              </div>
            </SlideRight>
          </div>
        </div>
      </section>

      {/* ═══════ 6. COPY TRADING — 核心卖点详解 ═══════ */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <FadeUp>
          <div className="text-center mb-10">
            <span className="text-xs uppercase tracking-widest text-brand-400 mb-2 block">FEATURES</span>
            <h2 className="text-2xl font-bold text-zinc-100 mb-2">{t.home.copyTitle}</h2>
            <p className="text-sm text-zinc-400 max-w-xl mx-auto">{t.home.copySubtitle}</p>
          </div>
        </FadeUp>
        <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {COPY_FEATURES.map((f) => (
            <StaggerItem key={f.title}>
              <HoverScale>
                <CopyFeatureCard {...f} />
              </HoverScale>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ═══════ 7. HOW IT WORKS — 三步开始 ═══════ */}
      <section className="border-y border-surface-3 bg-surface-0">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <FadeUp>
            <div className="text-center mb-10">
              <span className="text-xs uppercase tracking-widest text-brand-400 mb-2 block">{t.home.howItWorks}</span>
              <h2 className="text-2xl font-bold text-zinc-100">{t.home.stepsTitle}</h2>
            </div>
          </FadeUp>
          <Stagger className="space-y-4" stagger={0.15}>
            <StaggerItem><StepCard num="01" title={t.home.step1Title} desc={t.home.step1Desc} /></StaggerItem>
            <StaggerItem><StepCard num="02" title={t.home.step2Title} desc={t.home.step2Desc} /></StaggerItem>
            <StaggerItem><StepCard num="03" title={t.home.step3Title} desc={t.home.step3Desc} /></StaggerItem>
          </Stagger>
          <FadeUp delay={0.5}>
            <div className="text-center mt-8">
              <Link href="/copy-trading">
                <Button size="lg" className="gap-2 bg-brand-600 hover:bg-brand-700 text-white px-8">
                  {t.home.startCopyNow}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <p className="mt-3 text-xs text-zinc-600">{t.common.noSignup}</p>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ═══════ 9. AI MODELING ═══════ */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <FadeUp>
          <div className="text-center mb-12">
            <span className="text-xs uppercase tracking-widest text-brand-400 mb-2 block">{t.ai.sectionLabel}</span>
            <h2 className="text-2xl font-bold text-zinc-100 mb-3">{t.ai.title}</h2>
            <p className="text-sm text-zinc-400 max-w-xl mx-auto">{t.ai.subtitle}</p>
          </div>
        </FadeUp>

        {/* AI Stats */}
        <Stagger className="flex items-center justify-center gap-10 mb-10" stagger={0.1}>
          {[
            { val: '87%', label: t.ai.accuracy },
            { val: '240+', label: t.ai.models },
            { val: '1.2K', label: t.ai.signals },
            { val: '50K+', label: t.ai.backtests },
          ].map(s => (
            <StaggerItem key={s.label}>
              <div className="text-center">
                <div className="text-xl font-bold text-brand-400">{s.val}</div>
                <div className="text-xs text-zinc-500 mt-1">{s.label}</div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>

        {/* AI Feature Cards */}
        <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8" stagger={0.1}>
          {[
            { icon: Cpu, title: t.ai.f1Title, desc: t.ai.f1Desc },
            { icon: RefreshCw, title: t.ai.f2Title, desc: t.ai.f2Desc },
            { icon: Zap, title: t.ai.f3Title, desc: t.ai.f3Desc },
            { icon: Users, title: t.ai.f4Title, desc: t.ai.f4Desc },
          ].map(f => (
            <StaggerItem key={f.title}>
              <HoverScale>
                <div className="rounded-xl border border-surface-3 bg-surface-1 p-5 hover:border-brand-500/30 transition-colors">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/15 text-brand-400">
                      <f.icon className="h-4 w-4" />
                    </div>
                    <h4 className="text-sm font-semibold text-zinc-200">{f.title}</h4>
                  </div>
                  <p className="text-xs text-zinc-500 leading-relaxed">{f.desc}</p>
                </div>
              </HoverScale>
            </StaggerItem>
          ))}
        </Stagger>

        <FadeIn delay={0.4}>
          <div className="text-center">
            <Badge className="text-xs bg-brand-500/15 text-brand-400 border border-brand-500/30 px-4 py-1.5">
              {t.ai.comingSoon}
            </Badge>
          </div>
        </FadeIn>
      </section>

      {/* ═══════ 10. PARTNERS / ECOSYSTEM ═══════ */}
      <section className="border-y border-surface-3 bg-surface-1/30">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <FadeUp>
            <div className="text-center mb-12">
              <span className="text-xs uppercase tracking-widest text-brand-400 mb-2 block">{t.partners.sectionLabel}</span>
              <h2 className="text-2xl font-bold text-zinc-100 mb-3">{t.partners.title}</h2>
              <p className="text-sm text-zinc-400 max-w-xl mx-auto">{t.partners.subtitle}</p>
            </div>
          </FadeUp>
          <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" stagger={0.08}>
            {[
              { name: 'Polymarket', desc: t.partners.polymarket, color: 'text-purple-400 bg-purple-500/15' },
              { name: 'Discord', desc: t.partners.discord, color: 'text-indigo-400 bg-indigo-500/15' },
              { name: 'Telegram', desc: t.partners.telegram, color: 'text-blue-400 bg-blue-500/15' },
              { name: 'UMA', desc: t.partners.uma, color: 'text-red-400 bg-red-500/15' },
              { name: 'The Graph', desc: t.partners.theGraph, color: 'text-violet-400 bg-violet-500/15' },
              { name: 'Chainlink', desc: t.partners.chainlink, color: 'text-blue-300 bg-blue-400/15' },
            ].map(p => (
              <StaggerItem key={p.name}>
                <HoverScale>
                  <div className="rounded-xl border border-surface-3 bg-surface-1 p-5 hover:border-surface-4 transition-colors">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold', p.color)}>
                        {p.name[0]}
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-200">{p.name}</h4>
                    </div>
                    <p className="text-xs text-zinc-500 leading-relaxed">{p.desc}</p>
                  </div>
                </HoverScale>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ═══════ 11. TOP TRADERS / TESTIMONIALS ═══════ */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <FadeUp>
          <div className="text-center mb-12">
            <span className="text-xs uppercase tracking-widest text-brand-400 mb-2 block">{t.testimonials.sectionLabel}</span>
            <h2 className="text-2xl font-bold text-zinc-100 mb-3">{t.testimonials.title}</h2>
            <p className="text-sm text-zinc-400 max-w-xl mx-auto">{t.testimonials.subtitle}</p>
          </div>
        </FadeUp>
        <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-5" stagger={0.12}>
          {MOCK_TRADERS.map(trader => (
            <StaggerItem key={trader.name}>
              <HoverScale>
                <div className="rounded-xl border border-surface-3 bg-surface-1 p-5 hover:border-brand-500/30 transition-colors">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/15 text-brand-400 text-sm font-bold">
                      {trader.name.slice(0, 2)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-zinc-200">{trader.name}</div>
                      <div className="text-xs text-zinc-500">{t.testimonials.since} {trader.since}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div>
                      <div className="text-xs text-zinc-500">{t.testimonials.totalPnl}</div>
                      <div className="text-sm font-bold text-green-400">{trader.pnl}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-500">{t.testimonials.winRate}</div>
                      <div className="text-sm font-bold text-zinc-200">{trader.winRate}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-500">{t.testimonials.trades}</div>
                      <div className="text-sm font-bold text-zinc-200">{trader.trades}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-500">{t.testimonials.copiers}</div>
                      <div className="text-sm font-bold text-brand-400">{trader.copiers}</div>
                    </div>
                  </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" className="flex-1 text-xs">{t.testimonials.viewProfile}</Button>
                <Button size="sm" className="flex-1 text-xs bg-brand-600 hover:bg-brand-700 text-white">{t.testimonials.startCopying}</Button>
              </div>
            </div>
              </HoverScale>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ═══════ 12. CTA ═══════ */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <ScaleIn>
          <div className="rounded-2xl bg-gradient-to-br from-brand-600/15 via-brand-500/10 to-brand-700/15 border border-brand-500/20 text-center py-14 px-8">
            <h2 className="text-2xl font-bold text-zinc-100 mb-3">{t.home.ctaTitle}</h2>
            <p className="text-sm text-zinc-400 mb-8 max-w-lg mx-auto">{t.home.ctaDesc}</p>
            <Link href="/markets">
              <Button size="lg" className="gap-2 bg-brand-600 hover:bg-brand-700 text-white px-8">
                {t.common.launchApp}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </ScaleIn>
      </section>
    </MainLayout>
  );
}
