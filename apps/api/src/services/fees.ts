/**
 * Polymarket 费用计算
 *
 * 公式: fee = C × feeRate × p × (1 - p)
 *   C = 份额数量
 *   p = 份额价格 (0-1)
 *   feeRate = 按市场类别确定
 *
 * - Maker 不收费，只有 Taker 付费
 * - 地缘政治和世界事件市场零费用
 * - 费用四舍五入到 5 位小数，最小 0.00001 USDC
 */

// ============ 费率表 ============

export const FEE_RATES: Record<string, number> = {
  crypto: 0.072,
  sports: 0.03,
  finance: 0.04,
  politics: 0.04,
  mentions: 0.04,
  tech: 0.04,
  economy: 0.05,
  culture: 0.05,
  weather: 0.05,
  other: 0.05,
  geopolitics: 0,    // 零费用
  world: 0,          // 零费用
};

// ============ 费用计算 ============

/**
 * 计算 Taker 费用 (USDC)
 *
 * @param size     - 份额数量 (C)
 * @param price    - 份额价格 (0-1)
 * @param category - 市场类别（小写）
 * @returns 费用金额 (USDC)，四舍五入到 5 位小数
 */
export function calculateTakerFee(size: number, price: number, category: string): number {
  const rate = FEE_RATES[category.toLowerCase()] ?? FEE_RATES.other;
  if (rate === 0) return 0;

  const raw = size * rate * price * (1 - price);
  const rounded = Math.round(raw * 100000) / 100000;

  // 最小费用 0.00001 USDC
  return rounded < 0.00001 ? 0 : rounded;
}

/**
 * 批量计算不同价格下的费用（用于前端费用曲线展示）
 */
export function feeTable(size: number, category: string): Array<{ price: number; fee: number }> {
  const prices = [0.01, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50,
                  0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.99];
  return prices.map(p => ({ price: p, fee: calculateTakerFee(size, p, category) }));
}

/**
 * 获取某个类别的费率
 */
export function getFeeRate(category: string): number {
  return FEE_RATES[category.toLowerCase()] ?? FEE_RATES.other;
}

/**
 * 判断市场是否免费
 */
export function isFeeFree(category: string): boolean {
  return getFeeRate(category) === 0;
}
