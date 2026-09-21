'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber, formatPercent, timeAgo, cn } from '@/lib/utils';
import { api } from '@/lib/api-client';
import { useT } from '@/i18n';
import type { MarketEvent, ApiResponse } from '@polyhub/types';
import {
  ArrowLeft, ExternalLink, MessageSquare, Star,
  Filter, ArrowUpDown, ChevronDown,
} from 'lucide-react';
import Link from 'next/link';
import { ChatRoom } from '@/components/market/chat-room';

// ============ Mock data for UI ============

const MOCK_TRADES = [
  { time: '1m', user: 'opinon', badges: ['🐸','😎','🤑'], side: 'sell' as const, amount: 110, outcome: 'No change', price: 99.9, value: 110 },
  { time: '4m', user: 'GoatedOnTheS..', badges: ['🐸','😎'], side: 'buy' as const, amount: 2000, outcome: '50+ bps decrease', price: 0.1, value: 0, tag: '50+·2.0K' },
  { time: '14m', user: 'Dreybeck', badges: ['🐸','😎','🤑'], side: 'sell' as const, amount: 601, outcome: 'No change', price: 99.9, value: 601 },
  { time: '19m', user: '0x11789', badges: ['🐸','🐸','🐸'], side: 'sell' as const, amount: 12973, outcome: 'No change', price: 99.9, value: 12960, tag: 'No·39K' },
  { time: '19m', user: 'pisch88', badges: ['😎','😎','🐸'], side: 'sell' as const, amount: 2112, outcome: 'No change', price: 99.9, value: 2109 },
  { time: '39m', user: 'pako', badges: ['🐸','🐸','💎'], side: 'sell' as const, amount: 50000, outcome: 'No change', price: 99.9, value: 49950, tag: 'No·270K' },
  { time: '39m', user: 'abeltesfaye', badges: ['🐸','🐸','😎'], side: 'buy' as const, amount: 1000, outcome: 'No change', price: 0.1, value: 1 },
];

// ============ Sub-components ============

function SubMarketToolbar() {
  const t = useT();
  const [view, setView] = useState<'split' | 'tab'>('split');
  return (
    <div className="flex items-center gap-2 mb-4 overflow-x-auto scrollbar-hide">
      <span className="text-sm font-medium text-zinc-300 shrink-0">{t.nav.markets}</span>
      <button className="flex items-center gap-1 rounded-lg border border-surface-3 bg-surface-1 px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-200">
        <Filter className="h-3 w-3" /> {t.detail.filter}
      </button>
      <button className="flex items-center gap-1 rounded-lg border border-surface-3 bg-surface-1 px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-200">
        <ArrowUpDown className="h-3 w-3" /> {t.detail.price}
      </button>

      <div className="flex rounded-lg border border-surface-3 bg-surface-1 overflow-hidden">
        <button
          onClick={() => setView('split')}
          className={cn('px-2.5 py-1 text-xs font-medium transition-colors',
            view === 'split' ? 'bg-brand-600 text-white' : 'text-zinc-400 hover:text-zinc-200')}
        >
          {t.detail.split}
        </button>
        <button
          onClick={() => setView('tab')}
          className={cn('px-2.5 py-1 text-xs font-medium transition-colors',
            view === 'tab' ? 'bg-brand-600 text-white' : 'text-zinc-400 hover:text-zinc-200')}
        >
          {t.detail.tab}
        </button>
      </div>

      <button className="rounded-lg border border-surface-3 bg-blue-600/20 p-1.5 text-blue-400">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>
      </button>
      <button className="rounded-lg border border-surface-3 bg-red-600/20 p-1.5 text-red-400">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
      </button>

      <div className="h-4 w-px bg-surface-3 shrink-0" />

      <span className="text-xs text-zinc-500 shrink-0">{t.detail.dec}</span>
      <span className="text-xs text-zinc-500 shrink-0">{t.detail.flipOff}</span>
    </div>
  );
}

function MiniOrderBook({ yesPrice }: { yesPrice: number }) {
  const t = useT();
  const bids = [
    { price: yesPrice * 100, size: Math.floor(Math.random() * 2000000), total: 0 },
    { price: (yesPrice - 0.001) * 100, size: Math.floor(Math.random() * 1000), total: 0 },
    { price: (yesPrice - 0.003) * 100, size: Math.floor(Math.random() * 60000), total: 0 },
  ];
  let runTotal = 0;
  bids.forEach(b => { runTotal += b.size; b.total = runTotal; });

  return (
    <div className="flex gap-4 mt-2">
      {/* Bids */}
      <div className="flex-1">
        <div className="grid grid-cols-3 text-xs text-zinc-500 mb-1 px-1">
          <span></span><span className="text-right">{t.detail.size}</span><span className="text-right">{t.detail.total}</span>
        </div>
        {bids.map((b, i) => (
          <div key={i} className="relative grid grid-cols-3 text-xs py-0.5 px-1">
            <div className="absolute inset-0 bg-green-500/8 rounded" style={{ width: `${Math.min((b.total / (runTotal || 1)) * 100, 100)}%` }} />
            <span className="relative text-green-400 font-mono">{b.price.toFixed(1)}¢</span>
            <span className="relative text-right text-zinc-400 font-mono">{formatNumber(b.size)}</span>
            <span className="relative text-right text-zinc-400 font-mono">${formatNumber(b.total)}</span>
          </div>
        ))}
      </div>
      {/* Asks */}
      <div className="flex-1">
        <div className="text-xs text-zinc-600 text-center py-2">{t.detail.noAsks}</div>
      </div>
    </div>
  );
}

function SubMarketCard({
  question, yesPrice, volume, liquidity, index,
  proposer, timeAgoStr, selected, onClick,
}: {
  question: string; yesPrice: number; volume: number; liquidity: number;
  index: number; proposer?: string; timeAgoStr: string;
  selected?: boolean; onClick?: () => void;
}) {
  const t = useT();
  const noPrice = 1 - yesPrice;

  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl border bg-surface-1 p-4 mb-3 cursor-pointer transition-colors",
        selected ? "border-brand-500" : "border-surface-3 hover:border-surface-2",
      )}
    >
      {/* Question + Yes price */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="text-sm font-medium text-zinc-200 flex-1">{question}</h3>
        <div className="text-right shrink-0">
          <div className="text-lg font-bold text-zinc-100">{(yesPrice * 100).toFixed(1)}¢</div>
          <div className="text-xs text-zinc-500">○ {t.markets.yes}</div>
        </div>
      </div>

      {/* Time stats */}
      <div className="flex items-center gap-3 text-xs text-zinc-500 mb-3">
        <span>5m: -</span>
        <span>30m: -</span>
        <span>3h: <span className="text-green-400">+0.2¢</span></span>
        <span>1d: <span className="text-green-400">+0.2¢</span></span>
      </div>

      {/* Vol + Liq */}
      <div className="flex items-center gap-3 text-xs text-zinc-500 mb-3">
        <span>{t.markets.vol}: ${formatNumber(volume)}</span>
        <span>·</span>
        <span>{t.markets.liq}: ${formatNumber(liquidity)}</span>
      </div>

      {/* Mini Orderbook */}
      <MiniOrderBook yesPrice={yesPrice} />

      {/* Bottom: Proposer + time + actions */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-surface-3">
        <div className="flex items-center gap-2">
          {proposer && (
            <>
              <Badge variant="success" className="text-xs">{t.detail.propose}</Badge>
              <Badge variant="danger" className="text-xs">
                {yesPrice > 0.5 ? t.markets.yes : t.markets.no}
              </Badge>
              <span className="text-xs text-zinc-500">{proposer}</span>
              <span className="text-xs text-zinc-600">🐸 😎 🤑</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>{timeAgoStr}</span>
          <span className="text-zinc-600">—</span>
          <span>→ 1</span>
          <MessageSquare className="h-3 w-3" />
        </div>
      </div>

      {/* Dispute button */}
      <div className="mt-2">
        <button className="rounded-lg bg-red-600/20 border border-red-500/30 px-3 py-1 text-xs text-red-400 hover:bg-red-600/30 transition-colors">
          {t.detail.dispute}
        </button>
      </div>
    </div>
  );
}

function EliminatedSection({
  items, event, selectedMarketIdx, onSelect,
}: {
  items: Array<{ m: { id: string; question?: string; outcome: string; price: number | string }; i: number }>;
  event: MarketEvent;
  selectedMarketIdx: number;
  onSelect: (i: number) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full rounded-lg border border-surface-3 bg-surface-2 px-4 py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
      >
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        <span>{items.length} 个已淘汰选项</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {items.map(({ m, i }) => {
            const price = typeof m.price === 'string' ? parseFloat(m.price) : m.price;
            return (
              <SubMarketCard
                key={m.id + i}
                question={m.question || m.outcome}
                yesPrice={price}
                volume={event.volume / event.market_count}
                liquidity={event.liquidity / event.market_count}
                index={i}
                timeAgoStr=""
                selected={selectedMarketIdx === i}
                onClick={() => onSelect(i)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function TradeActivityFeed({ marketName }: { marketName?: string }) {
  const t = useT();
  const [tradeType, setTradeType] = useState<'cash' | 'tokens'>('tokens');
  const [side, setSide] = useState<'all' | 'buy' | 'sell'>('all');
  const [amountFilter, setAmountFilter] = useState(100);

  const sideOptions = [
    { label: t.markets.buy, value: 'buy' as const },
    { label: t.markets.sell, value: 'sell' as const },
    { label: t.common.all, value: 'all' as const },
  ];

  const amounts = [
    { label: t.common.all, value: 0 },
    { label: '100', value: 100 },
    { label: '1K', value: 1000 },
    { label: '10K', value: 10000 },
    { label: '100K', value: 100000 },
  ];

  return (
    <div className="rounded-xl border border-surface-3 bg-surface-1 flex flex-col overflow-hidden h-full">
      {/* Header filters */}
      <div className="p-3 border-b border-surface-3 space-y-2">
        <div className="flex items-center gap-3 text-xs flex-wrap">
          <span className="text-zinc-500">{t.detail.type}:</span>
          <div className="flex rounded-lg border border-surface-3 overflow-hidden">
            <button
              onClick={() => setTradeType('cash')}
              className={cn('px-2 py-1 text-xs', tradeType === 'cash' ? 'bg-surface-3 text-zinc-200' : 'text-zinc-500')}
            >{t.detail.cash}</button>
            <button
              onClick={() => setTradeType('tokens')}
              className={cn('px-2 py-1 text-xs', tradeType === 'tokens' ? 'bg-brand-600 text-white' : 'text-zinc-500')}
            >{t.detail.tokens}</button>
          </div>

          <span className="text-zinc-500">{t.detail.side}:</span>
          {sideOptions.map(s => (
            <button
              key={s.value}
              onClick={() => setSide(s.value)}
              className={cn('text-xs', side === s.value ? 'text-zinc-200' : 'text-zinc-500 hover:text-zinc-300')}
            >{s.label}</button>
          ))}

          <span className="text-zinc-500">{t.detail.amount}:</span>
          {amounts.map(a => (
            <button
              key={a.value}
              onClick={() => setAmountFilter(a.value)}
              className={cn('px-1.5 py-0.5 rounded text-xs',
                amountFilter === a.value ? 'bg-brand-600 text-white' : 'text-zinc-500 hover:text-zinc-300')}
            >{a.label}</button>
          ))}
        </div>

        {/* User search */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500">{t.detail.user}:</span>
          <input
            placeholder={t.detail.searchProfiles}
            className="flex-1 rounded-lg border border-surface-3 bg-surface-2 px-2.5 py-1 text-xs text-zinc-300 placeholder:text-zinc-600 outline-none focus:border-brand-500"
          />
          <Badge className="text-xs cursor-pointer">{t.detail.insider} 🎯</Badge>
          <Badge className="text-xs cursor-pointer">PNL ↓</Badge>
        </div>
      </div>

      {/* Market name indicator */}
      {marketName && (
        <div className="px-3 py-2 border-b border-surface-3">
          <span className="text-xs text-zinc-300 font-medium line-clamp-1">{marketName}</span>
        </div>
      )}

      {/* Updated time */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-3 text-xs text-zinc-600">
        <span>← {t.common.updatedAgo.replace('{n}', '9')}</span>
        <button className="text-zinc-500 hover:text-zinc-300">↻</button>
      </div>

      {/* Trade list */}
      <div className="flex-1 overflow-y-auto">
        {MOCK_TRADES.map((trade, i) => (
          <div key={i} className="flex items-center gap-2 px-3 py-2.5 border-b border-surface-3/50 hover:bg-surface-2/50 transition-colors text-xs">
            <span className="text-zinc-600 w-8 shrink-0">{trade.time}</span>
            <span className="font-medium text-zinc-200 truncate max-w-[100px]">{trade.user}</span>
            <span className="shrink-0">{trade.badges.join('')}</span>
            {trade.tag && (
              <Badge variant={trade.side === 'buy' ? 'success' : 'danger'} className="text-[10px] shrink-0">
                {trade.tag}
              </Badge>
            )}
            <span className="text-zinc-500 shrink-0">🔍</span>
            <span className={cn('shrink-0 font-medium', trade.side === 'buy' ? 'text-green-400' : 'text-red-400')}>
              {trade.side === 'buy' ? t.markets.buy : t.markets.sell}
            </span>
            <span className="text-zinc-300 shrink-0">{formatNumber(trade.amount)}</span>
            <span className="text-zinc-100 font-medium truncate">{trade.outcome}</span>
            <span className="text-zinc-500 ml-auto shrink-0">
              @ {trade.price}¢ (${formatNumber(trade.value)})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ Main Page ============

export default function MarketDetailPage() {
  const t = useT();
  const params = useParams();
  const id = params?.id as string;

  const [event, setEvent] = useState<MarketEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [selectedMarketIdx, setSelectedMarketIdx] = useState(0);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.get<ApiResponse<MarketEvent>>(`/api/v1/markets/event/${id}`)
      .then((res) => {
        if (res.success && res.data) {
          setEvent(res.data);
        } else {
          setError(res.error ?? t.common.eventNotFound);
        }
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id, t.common.eventNotFound]);

  const cats = t.markets.categories as Record<string, string>;

  if (loading) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-[1400px] px-4 py-6">
          <Skeleton className="h-10 w-64 mb-3" />
          <Skeleton className="h-5 w-96 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 space-y-3">
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
            </div>
            <div className="lg:col-span-2">
              <Skeleton className="h-[500px]" />
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (error || !event) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <p className="text-lg text-zinc-400 mb-4">{error ?? t.common.noData}</p>
          <Link href="/markets">
            <Button variant="secondary" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              {t.nav.markets}
            </Button>
          </Link>
        </div>
      </MainLayout>
    );
  }

  const catLabel = cats[event.category] ?? event.category;

  return (
    <MainLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-6">

        {/* ===== Header ===== */}
        <div className="mb-6">
          <div className="flex items-start gap-4 mb-3">
            {event.image && (
              <div className="shrink-0 w-14 h-14 rounded-xl overflow-hidden bg-surface-3">
                <img src={event.image} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-zinc-100">{event.title}</h1>
                <a
                  href={`https://polymarket.com/event/${event.slug ?? event.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-500 hover:text-zinc-300"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
              <div className="flex items-center gap-4 mt-1 text-sm text-zinc-400">
                <span>{t.markets.vol}: <span className="text-zinc-200">${formatNumber(event.volume)}</span></span>
                <span>·</span>
                <span>{t.markets.liq}: <span className="text-zinc-200">${formatNumber(event.liquidity)}</span></span>
                <span>·</span>
                <span><span className="text-zinc-200">{event.market_count}</span> {t.markets.mkts}</span>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <span className="rounded-full bg-surface-2 border border-surface-3 px-2.5 py-0.5 text-xs text-zinc-400">
              {catLabel}
            </span>
          </div>

          {/* Sub-event tabs */}
          {event.market_count > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
              {event.markets.slice(0, 6).map((m, i) => (
                <button
                  key={m.id + i}
                  onClick={() => setActiveTab(i)}
                  className={cn(
                    'shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors border',
                    activeTab === i
                      ? 'bg-brand-600/20 border-brand-500/50 text-brand-400'
                      : 'bg-surface-2 border-surface-3 text-zinc-400 hover:text-zinc-200',
                  )}
                >
                  {m.outcome.length > 20 ? m.outcome.slice(0, 20) + '...' : m.outcome}
                </button>
              ))}
              {event.markets.length > 6 && (
                <span className="text-xs text-zinc-500 shrink-0">+{event.markets.length - 6} {t.common.more}</span>
              )}
              <div className="flex items-center gap-1 ml-2 text-zinc-500">
                <MessageSquare className="h-3.5 w-3.5" />
                <span className="text-xs">{event.comment_count}</span>
              </div>
            </div>
          )}
        </div>

        {/* ===== Two-column layout ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left: Sub-markets list */}
          <div className="lg:col-span-3">
            <SubMarketToolbar />
            {(() => {
              const ELIMINATED_THRESHOLD = 0.02;
              const active: Array<{ m: typeof event.markets[0]; i: number }> = [];
              const eliminated: Array<{ m: typeof event.markets[0]; i: number }> = [];
              event.markets.forEach((m, i) => {
                const price = typeof m.price === 'string' ? parseFloat(m.price) : m.price;
                if (price < ELIMINATED_THRESHOLD && event.market_count > 2) {
                  eliminated.push({ m, i });
                } else {
                  active.push({ m, i });
                }
              });
              return (
                <>
                  {active.map(({ m, i }) => {
                    const price = typeof m.price === 'string' ? parseFloat(m.price) : m.price;
                    return (
                      <SubMarketCard
                        key={m.id + i}
                        question={m.question || m.outcome}
                        yesPrice={price}
                        volume={event.volume / event.market_count}
                        liquidity={event.liquidity / event.market_count}
                        index={i}
                        proposer={i === 0 ? '0x8DB5...' : i === 1 ? '0xE397...' : undefined}
                        timeAgoStr={`${Math.floor(Math.random() * 40) + 10}m ago`}
                        selected={selectedMarketIdx === i}
                        onClick={() => setSelectedMarketIdx(i)}
                      />
                    );
                  })}
                  {eliminated.length > 0 && (
                    <EliminatedSection
                      items={eliminated}
                      event={event}
                      selectedMarketIdx={selectedMarketIdx}
                      onSelect={setSelectedMarketIdx}
                    />
                  )}
                </>
              );
            })()}
          </div>

          {/* Right: Trade activity feed + Chat */}
          <div className="lg:col-span-2 lg:sticky lg:top-20 lg:self-start space-y-4">
            <div className="max-h-[420px] overflow-hidden flex flex-col">
              <TradeActivityFeed marketName={event.markets[selectedMarketIdx]?.question || event.markets[selectedMarketIdx]?.outcome} />
            </div>
            <ChatRoom marketId={id} />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
