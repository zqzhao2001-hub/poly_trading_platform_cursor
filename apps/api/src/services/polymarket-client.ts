import { ClobClient, Side, OrderType, type TickSize, type OrderPayload } from '@polymarket/clob-client-v2';
import { createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { polygon } from 'viem/chains';
import { getEnv } from '@polyhub/config';

/**
 * Polymarket CLOB V2 客户端管理器
 *
 * 职责:
 * - 管理用户的 ClobClient 实例（按钱包地址缓存）
 * - 封装下单、取消、查询等操作
 * - 统一错误处理
 */

// 缓存已初始化的客户端
const clientCache = new Map<string, ClobClient>();

const HOST = 'https://clob.polymarket.com';
const CHAIN_ID = 137; // Polygon mainnet

// PolyHub Builder Code — Polymarket Builder Program 分成追踪
const BUILDER_CODE = '0xf7499ee25ebbec5af97900dd9cf7b9b4d524270d6a7d679ab996ef88069dc534';

export { Side, OrderType, BUILDER_CODE };

/**
 * 为指定私钥创建或获取已缓存的 ClobClient
 */
export async function getOrCreateClient(privateKey: string): Promise<ClobClient> {
  const account = privateKeyToAccount(privateKey as `0x${string}`);
  const address = account.address.toLowerCase();

  if (clientCache.has(address)) {
    return clientCache.get(address)!;
  }

  const signer = createWalletClient({
    account,
    chain: polygon,
    transport: http(),
  });

  // 先创建临时客户端获取 API 凭证
  const tempClient = new ClobClient({
    host: HOST,
    chain: CHAIN_ID,
    signer,
  });

  const apiCreds = await tempClient.createOrDeriveApiKey();

  // 创建完整客户端
  const client = new ClobClient({
    host: HOST,
    chain: CHAIN_ID,
    signer,
    creds: apiCreds,
    signatureType: 0, // EOA
    funderAddress: account.address,
  });

  clientCache.set(address, client);
  return client;
}

/**
 * 使用已有 API 凭证初始化客户端（用于前端传入凭证的场景）
 */
export async function createClientWithCreds(
  privateKey: string,
  creds: { key: string; secret: string; passphrase: string },
): Promise<ClobClient> {
  const account = privateKeyToAccount(privateKey as `0x${string}`);

  const signer = createWalletClient({
    account,
    chain: polygon,
    transport: http(),
  });

  return new ClobClient({
    host: HOST,
    chain: CHAIN_ID,
    signer,
    creds,
    signatureType: 0,
    funderAddress: account.address,
  });
}

// ============ 交易操作 ============

export interface PlaceOrderParams {
  tokenID: string;
  price: number;
  size: number;
  side: Side;
  tickSize?: TickSize;
  negRisk?: boolean;
  orderType?: OrderType;
}

/**
 * 下限价单 (GTC)
 */
export async function placeOrder(client: ClobClient, params: PlaceOrderParams) {
  const {
    tokenID,
    price,
    size,
    side,
    tickSize = '0.01',
    negRisk = false,
    orderType = OrderType.GTC,
  } = params;

  return client.createAndPostOrder(
    { tokenID, price, size, side, builderCode: BUILDER_CODE },
    { tickSize, negRisk },
    orderType as OrderType.GTC,
  );
}

/**
 * 下市价单 (FOK)
 */
export async function placeMarketOrder(
  client: ClobClient,
  params: { tokenID: string; amount: number; side: Side; tickSize?: TickSize; negRisk?: boolean },
) {
  const { tokenID, amount, side, tickSize = '0.01', negRisk = false } = params;

  return client.createAndPostMarketOrder(
    { tokenID, amount, side },
    { tickSize, negRisk },
    OrderType.FOK,
  );
}

/**
 * 取消订单
 */
export async function cancelOrder(client: ClobClient, orderID: string) {
  return client.cancelOrder({ orderID } as OrderPayload);
}

/**
 * 获取当前挂单
 */
export async function getOpenOrders(client: ClobClient) {
  return client.getOpenOrders();
}

/**
 * 获取交易历史
 */
export async function getTrades(client: ClobClient) {
  return client.getTrades();
}

/**
 * 获取订单簿
 */
export async function getOrderBook(client: ClobClient, tokenID: string) {
  return client.getOrderBook(tokenID);
}

/**
 * 清除客户端缓存
 */
export function clearClientCache(address?: string) {
  if (address) {
    clientCache.delete(address.toLowerCase());
  } else {
    clientCache.clear();
  }
}
