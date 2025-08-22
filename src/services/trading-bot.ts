// src/services/tradingBot.ts
import { FastifyInstance } from "fastify";
import { EMA } from "./ema-strategy";

type Position = {
  symbol: string;
  qty: number; // base asset qty
  entryPrice: number;
};

export class TradingBot {
  private app: FastifyInstance;
  private running = false;
  private emaFast = new Map<string, EMA>();
  private emaSlow = new Map<string, EMA>();
  private lastPrice = new Map<string, number>();
  private position = new Map<string, Position>();
  private symbols: string[];

  constructor(app: FastifyInstance, symbols: string[]) {
    this.app = app;
    this.symbols = symbols;
    for (const s of symbols) {
      this.emaFast.set(s, new EMA(9));
      this.emaSlow.set(s, new EMA(21));
    }
  }

  start() {
    if (this.running) return;
    this.running = true;

    // Atualiza lastPrice a partir do stream de trade
    this.app.priceStream.on("price", (tick) => {
      this.lastPrice.set(tick.symbol, tick.price);
    });

    // Reage a candle FINAL (closes) — sinal da estratégia
    this.app.eventBus.on("candle:final", (candle: any) => {
      if (!this.running) return;
      if (!this.symbols.includes(candle.symbol)) return;

      const fast = this.emaFast.get(candle.symbol)!;
      const slow = this.emaSlow.get(candle.symbol)!;
      const prevFast = fast.value ?? candle.c;
      const prevSlow = slow.value ?? candle.c;

      const f = fast.next(candle.c);
      const s = slow.next(candle.c);

      const hadPos = this.position.has(candle.symbol);
      const crossUp = prevFast <= prevSlow && f > s;
      const crossDown = prevFast >= prevSlow && f < s;

      if (crossUp && !hadPos) {
        this.buy(candle.symbol).catch((err) =>
          this.app.log.error({ err }, "Erro ao BUY"),
        );
      } else if (crossDown && hadPos) {
        this.sell(candle.symbol).catch((err) =>
          this.app.log.error({ err }, "Erro ao SELL"),
        );
      }
    });
  }

  stop() {
    this.running = false;
  }

  status() {
    const out: Record<string, any> = {};
    for (const s of this.symbols) {
      out[s] = {
        running: this.running,
        emaFast: this.emaFast.get(s)?.value,
        emaSlow: this.emaSlow.get(s)?.value,
        lastPrice: this.lastPrice.get(s),
        position: this.position.get(s) ?? null,
      };
    }
    return out;
  }

  private async buy(symbol: string) {
    const price = this.lastPrice.get(symbol);
    if (!price) return;

    // saldo USDT
    const account: any = await this.app.binance.getAccountInfo();
    const usdt = (account.balances || []).find((b: any) => b.asset === "USDT");
    const free = Number(usdt?.free ?? "0");

    // risco simples: 20% do saldo livre, mínimo 10 USDT
    let quoteToSpend = Math.max(10, free * 0.2);
    if (quoteToSpend > free) quoteToSpend = free;
    if (quoteToSpend < 10) {
      this.app.log.warn(`Saldo insuficiente para BUY ${symbol} (free USDT: ${free})`);
      return;
    }

    // filtros/quantização
    const info = await this.app.binance.getExchangeInfo(symbol);
    const { stepSize, minNotional } = (this.app.binance.constructor as any).parseFilters(info);
    if (quoteToSpend < minNotional) quoteToSpend = minNotional;

    let qty = quoteToSpend / price;
    qty = (this.app.binance.constructor as any).roundStep(qty, stepSize);
    if (qty <= 0) {
      this.app.log.warn(`Qty inválida após roundStep para ${symbol}`);
      return;
    }

    this.app.log.info(`Prestes a executar BUY para ${symbol}`);
    const order = await this.app.binance.placeOrder({
      symbol,
      side: "BUY",
      type: "MARKET",
      quantity: qty.toString(),
    }) as any;

    // média de preço (simples)
    const executedQty = Number(order.executedQty ?? qty);
    const cummQuote = Number(order.cummulativeQuoteQty ?? price * executedQty);
    const avg = cummQuote / (executedQty || 1);

    // persistir trade
    await this.app.prisma.trade.create({
      data: {
        symbol,
        side: "BUY",
        amount: executedQty,
        price: avg,
      } as any,
    });

    this.position.set(symbol, { symbol, qty: executedQty, entryPrice: avg });
    this.app.log.info({ symbol, qty: executedQty, avg }, "BUY executado");
  }

  private async sell(symbol: string) {
    const pos = this.position.get(symbol);
    if (!pos) return;

    const info = await this.app.binance.getExchangeInfo(symbol);
    const { stepSize } = (this.app.binance.constructor as any).parseFilters(info);

    let qty = (this.app.binance.constructor as any).roundStep(pos.qty, stepSize);
    if (qty <= 0) {
      this.app.log.warn(`Qty inválida para SELL ${symbol}`);
      return;
    }

    const order = await this.app.binance.placeOrder({
      symbol,
      side: "SELL",
      type: "MARKET",
      quantity: qty.toString(),
    }) as any;

    const executedQty = Number(order.executedQty ?? qty);
    const cummQuote = Number(order.cummulativeQuoteQty ?? 0);
    const avg = executedQty ? cummQuote / executedQty : this.lastPrice.get(symbol) ?? 0;

    await this.app.prisma.trade.create({
      data: {
        symbol,
        side: "SELL",
        amount: executedQty,
        price: avg,
      } as any,
    });

    this.position.delete(symbol);
    this.app.log.info({ symbol, qty: executedQty, avg }, "SELL executado");
  }
}
