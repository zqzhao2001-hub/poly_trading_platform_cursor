'use client';

import { useEffect } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { FadeUp, FadeIn, Stagger, StaggerItem, HoverScale, ScaleIn } from '@/components/ui/motion';
import { useCopyTradeStore } from '@/stores/copy-trade-store';
import { formatUSD } from '@/lib/utils';
import { Copy, Pause, Play, Trash2 } from 'lucide-react';
import { useT } from '@/i18n';

export default function CopyTradingPage() {
  const t = useT();
  const { configs, executions, pnl, fetchConfigs, fetchExecutions, fetchPnL } = useCopyTradeStore();

  useEffect(() => {
    fetchConfigs();
    fetchExecutions();
    fetchPnL();
  }, [fetchConfigs, fetchExecutions, fetchPnL]);

  return (
    <MainLayout>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {/* Header */}
        <FadeUp>
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600/20">
                <Copy className="h-5 w-5 text-brand-400" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-zinc-100">{t.copyTrade.title}</h1>
                <p className="text-zinc-400 text-sm">{t.copyTrade.subtitle}</p>
              </div>
            </div>
            <Button className="gap-2">
              <Copy className="h-4 w-4" />
              {t.copyTrade.addTrader}
            </Button>
          </div>
        </FadeUp>

        {/* Active Configs */}
        <FadeUp delay={0.1}>
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-zinc-100 mb-4">{t.copyTrade.following}</h2>
            {configs.length > 0 ? (
              <Stagger className="grid gap-4 md:grid-cols-2" stagger={0.08}>
                {configs.map((config) => (
                  <StaggerItem key={config.id}>
                    <HoverScale scale={1.015}>
                      <Card>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-base">
                              {config.trader_address.slice(0, 6)}...{config.trader_address.slice(-4)}
                            </CardTitle>
                            <Badge variant={config.status === 'active' ? 'success' : 'warning'}>
                              {config.status === 'active' ? t.copyTrade.active : t.copyTrade.paused}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                            <div>
                              <span className="text-zinc-500">{t.detail.type}: </span>
                              <span className="text-zinc-300">{config.amount_mode}</span>
                            </div>
                            <div>
                              <span className="text-zinc-500">{t.detail.amount}: </span>
                              <span className="text-zinc-300">
                                {config.amount_mode === 'fixed' ? formatUSD(config.fixed_amount ?? 0) : `${config.percentage ?? 100}%`}
                              </span>
                            </div>
                            <div>
                              <span className="text-zinc-500">{t.copyTrade.slippage}: </span>
                              <span className="text-zinc-300">{(config.slippage_tolerance * 100).toFixed(0)}%</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="secondary" className="gap-1">
                              {config.status === 'active' ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                              {config.status === 'active' ? t.copyTrade.pause : t.copyTrade.resume}
                            </Button>
                            <Button size="sm" variant="danger" className="gap-1">
                              <Trash2 className="h-3 w-3" />
                              {t.copyTrade.remove}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </HoverScale>
                  </StaggerItem>
                ))}
              </Stagger>
            ) : (
              <ScaleIn>
                <Card className="text-center py-12">
                  <CardContent>
                    <Copy className="h-12 w-12 mx-auto mb-4 text-zinc-600" />
                    <p className="text-zinc-400 mb-4">{t.copyTrade.noConfigs}</p>
                  </CardContent>
                </Card>
              </ScaleIn>
            )}
          </div>
        </FadeUp>

        {/* Recent Executions */}
        <FadeUp delay={0.2}>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100 mb-4">{t.copyTrade.recentExecutions}</h2>
            {executions.length > 0 ? (
              <Stagger className="space-y-2" stagger={0.04}>
                {executions.map((exec) => (
                  <StaggerItem key={exec.id}>
                    <div className="flex items-center gap-4 rounded-lg border border-surface-3 bg-surface-1 p-3 text-sm transition-colors hover:border-brand-500/30">
                      <Badge variant={exec.status === 'executed' ? 'success' : exec.status === 'failed' ? 'danger' : 'info'}>
                        {exec.status === 'executed' ? t.copyTrade.filled : exec.status === 'failed' ? t.copyTrade.failed : t.copyTrade.partial}
                      </Badge>
                      <span className="text-zinc-300">{exec.original_trade.side}</span>
                      <span className="text-zinc-500">{exec.original_trade.market_id.slice(0, 8)}...</span>
                      <span className="text-zinc-500 ml-auto">{exec.detection_latency_ms}ms</span>
                      <span className="text-xs text-zinc-600">{exec.detection_source}</span>
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
            ) : (
              <FadeIn>
                <p className="text-sm text-zinc-500">{t.copyTrade.noExecutions}</p>
              </FadeIn>
            )}
          </div>
        </FadeUp>
      </div>
    </MainLayout>
  );
}
