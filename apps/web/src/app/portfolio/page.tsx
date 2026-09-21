'use client';

import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FadeUp, FadeIn, Stagger, StaggerItem, ScaleIn } from '@/components/ui/motion';
import { formatUSD, formatPercent } from '@/lib/utils';
import { Activity, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { useT } from '@/i18n';

export default function PortfolioPage() {
  const t = useT();
  // TODO: 从 store 获取持仓数据
  const positions: Array<{
    market_id: string;
    question: string;
    outcome: string;
    size: number;
    avg_price: number;
    current_price: number;
    unrealized_pnl: number;
  }> = [];

  const totalValue = positions.reduce((sum, p) => sum + p.size * p.current_price, 0);
  const totalPnl = positions.reduce((sum, p) => sum + p.unrealized_pnl, 0);

  return (
    <MainLayout>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {/* Header */}
        <FadeUp>
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600/20">
              <Activity className="h-5 w-5 text-brand-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-zinc-100">{t.portfolio.title}</h1>
              <p className="text-zinc-400 text-sm">{t.portfolio.subtitle}</p>
            </div>
          </div>
        </FadeUp>

        {/* Summary Cards */}
        <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-8" stagger={0.1}>
          <StaggerItem>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/20">
                  <DollarSign className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <div className="text-xs text-zinc-500">{t.portfolio.totalValue}</div>
                  <div className="text-xl font-bold text-zinc-100">{formatUSD(totalValue)}</div>
                </div>
              </CardContent>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${totalPnl >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                  {totalPnl >= 0 ? <TrendingUp className="h-5 w-5 text-green-400" /> : <TrendingDown className="h-5 w-5 text-red-400" />}
                </div>
                <div>
                  <div className="text-xs text-zinc-500">{t.portfolio.unrealizedPnl}</div>
                  <div className={`text-xl font-bold ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatUSD(totalPnl)}
                  </div>
                </div>
              </CardContent>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/20">
                  <Activity className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <div className="text-xs text-zinc-500">{t.portfolio.positions}</div>
                  <div className="text-xl font-bold text-zinc-100">{positions.length}</div>
                </div>
              </CardContent>
            </Card>
          </StaggerItem>
        </Stagger>

        {/* Positions Table */}
        <FadeUp delay={0.3}>
          <Card>
            <CardHeader>
              <CardTitle>{t.portfolio.openOrders}</CardTitle>
            </CardHeader>
            <CardContent>
              {positions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-surface-3 text-left text-xs text-zinc-500">
                        <th className="pb-3 pr-4">{t.portfolio.market}</th>
                        <th className="pb-3 pr-4">{t.portfolio.outcome}</th>
                        <th className="pb-3 pr-4">{t.detail.size}</th>
                        <th className="pb-3 pr-4">{t.portfolio.avgPrice}</th>
                        <th className="pb-3 pr-4">{t.portfolio.currentPrice}</th>
                        <th className="pb-3">{t.portfolio.pnl}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {positions.map((pos) => (
                        <tr key={pos.market_id} className="border-b border-surface-3/50">
                          <td className="py-3 pr-4 text-zinc-200 max-w-[200px] truncate">{pos.question}</td>
                          <td className="py-3 pr-4">
                            <Badge variant={pos.outcome === 'Yes' ? 'success' : 'danger'}>{pos.outcome}</Badge>
                          </td>
                          <td className="py-3 pr-4 text-zinc-300">{pos.size}</td>
                          <td className="py-3 pr-4 text-zinc-300">{formatPercent(pos.avg_price)}</td>
                          <td className="py-3 pr-4 text-zinc-300">{formatPercent(pos.current_price)}</td>
                          <td className={`py-3 font-medium ${pos.unrealized_pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {formatUSD(pos.unrealized_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <ScaleIn>
                  <div className="text-center py-12 text-zinc-500">
                    <Activity className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>{t.portfolio.noPositions}</p>
                    <p className="text-sm mt-2">{t.portfolio.noPositions}</p>
                  </div>
                </ScaleIn>
              )}
            </CardContent>
          </Card>
        </FadeUp>
      </div>
    </MainLayout>
  );
}
