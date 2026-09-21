import { ClobClient, Side, OrderType, type OrderPayload } from '@polymarket/clob-client-v2';
import { createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { polygon } from 'viem/chains';
import { POLYMARKET_CLOB_URL } from '@polyhub/config';

interface ExecuteParams {
  market_id: string;
  token_id: string;
  side: 'BUY' | 'SELL';
  type: 'FOK' | 'LIMIT' | 'MARKET';
  size: number;
  price?: number;
  slippage?: number;
}

interface ExecuteResult {
  order_id: string;
  price: number;
  size: number;
  status: string;
}

/**
 * 交易执行器
 * 通过 Polymarket CLOB V2 API 执行交易
 */
export class TradeExecutor {
  private client: ClobClient | null = null;
  private privateKey: string | null = null;

  /**
   * 初始化执行器（需要用户私钥）
   */
  async init(privateKey: string): Promise<void> {
    this.privateKey = privateKey;
    const account = privateKeyToAccount(privateKey as `0x${string}`);
    const signer = createWalletClient({
      account,
      chain: polygon,
      transport: http(),
    });

    const tempClient = new ClobClient({
      host: POLYMARKET_CLOB_URL,
      chain: 137,
      signer,
    });

    const apiCreds = await tempClient.createOrDeriveApiKey();

    this.client = new ClobClient({
      host: POLYMARKET_CLOB_URL,
      chain: 137,
      signer,
      creds: apiCreds,
      signatureType: 0,
      funderAddress: account.address,
    });

    console.log('[Executor] Initialized with wallet:', account.address);
  }

  /**
   * 执行交易
   */
  async execute(params: ExecuteParams): Promise<ExecuteResult> {
    if (!this.client) {
      throw new Error('Executor not initialized. Call init() with a private key first.');
    }

    const side = params.side === 'BUY' ? Side.BUY : Side.SELL;

    console.log(`[Executor] Placing ${params.type} ${params.side} order: ${params.size} on ${params.token_id}`);

    if (params.type === 'FOK') {
      // 市价单 (Fill-or-Kill)
      const result = await this.client.createAndPostMarketOrder(
        {
          tokenID: params.token_id,
          amount: params.size,
          side,
        },
        { tickSize: '0.01' },
        OrderType.FOK,
      );

      return {
        order_id: result.orderID ?? '',
        price: params.price ?? 0,
        size: params.size,
        status: result.status ?? 'submitted',
      };
    } else {
      // 限价单 (GTC)
      if (!params.price) throw new Error('Price required for limit orders');

      const result = await this.client.createAndPostOrder(
        {
          tokenID: params.token_id,
          price: params.price,
          size: params.size,
          side,
        },
        { tickSize: '0.01' },
        OrderType.GTC,
      );

      return {
        order_id: result.orderID ?? '',
        price: params.price,
        size: params.size,
        status: result.status ?? 'submitted',
      };
    }
  }

  /**
   * 取消订单
   */
  async cancel(orderId: string): Promise<void> {
    if (!this.client) throw new Error('Executor not initialized');
    await this.client.cancelOrder({ orderID: orderId } as OrderPayload);
    console.log(`[Executor] Cancelled order ${orderId}`);
  }
}
