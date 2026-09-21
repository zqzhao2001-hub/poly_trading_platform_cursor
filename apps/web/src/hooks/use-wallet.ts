'use client';

import { useAccount, useBalance, useChainId } from 'wagmi';

/**
 * Hook: 获取当前钱包状态
 */
export function useWallet() {
  const { address, isConnected, isConnecting, connector } = useAccount();
  const chainId = useChainId();
  const { data: balance } = useBalance({
    address,
  });

  return {
    address,
    isConnected,
    isConnecting,
    chainId,
    connector,
    balance: balance ? {
      value: balance.value,
      formatted: balance.formatted,
      symbol: balance.symbol,
    } : null,
    /** 缩短的地址显示 */
    shortAddress: address
      ? `${address.slice(0, 6)}...${address.slice(-4)}`
      : null,
  };
}
