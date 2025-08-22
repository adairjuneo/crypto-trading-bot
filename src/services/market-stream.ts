import { EventEmitter } from "node:events";
import { BinanceWsStream } from "./binance-ws";
import { PrismaClient } from "@prisma/client";

export type PriceUpdate = {
  symbol: string;
  interval: string;
  price: number;
  ts: number;
  isFinal: boolean;
};

export class MarketStream extends EventEmitter {
  private prisma: PrismaClient;
  private streams: Map<string, BinanceWsStream> = new Map();
  private symbols: string[];
  private interval: string;

  constructor(prisma: PrismaClient, symbols: string[], interval: string) {
    super();
    this.prisma = prisma;
    this.symbols = symbols;
    this.interval = interval;
  }

  start() {
    const base = process.env.BINANCE_BASE_URL || "https://testnet.binance.vision";
    for (const sym of this.symbols) {
      const streamSym = sym.toLowerCase(); // btcusdt
      const url = `wss://testnet.binance.vision/ws/${streamSym}@kline_${this.interval}`;
      const binanceStream = new BinanceWsStream(url);

      binanceStream.on("kline", async (ev: any) => {
        const k = ev.k;
        const symbol = k.s;            // "BTCUSDT"
        const interval = k.i;          // "1m"
        const close = Number(k.c);
        const isFinal = !!k.x;
        const openTime = BigInt(k.t);
        const closeTime = BigInt(k.T);

        // Avisar os ouvintes (ex.: websocket do app)
        this.emit("price", <PriceUpdate>{
          symbol, interval, price: close, ts: Number(closeTime), isFinal
        });

        // Persistir se candle FINALIZADO
        if (isFinal) {
          try {
            await this.prisma.candle.upsert({
              where: {
                symbol_interval_openTime: {
                  symbol,
                  interval,
                  openTime,
                },
              },
              update: {
                closeTime,
                open: k.o,
                high: k.h,
                low: k.l,
                close: k.c,
                volume: k.v,
                isFinal: true,
              },
              create: {
                symbol,
                interval,
                openTime,
                closeTime,
                open: k.o,
                high: k.h,
                low: k.l,
                close: k.c,
                volume: k.v,
                isFinal: true,
              },
            });
          } catch (err) {
            this.emit("error", { symbol, err });
          }
        }
      });

      binanceStream.on("error", (err: any) => this.emit("error", { symbol: sym, err }));
      binanceStream.on("open", () => this.emit("open", { symbol: sym }));
      binanceStream.on("close", () => this.emit("close", { symbol: sym }));

      binanceStream.connect();
      this.streams.set(sym, binanceStream);
    }
  }

  stop() {
    for (const s of this.streams.values()) s.disconnect();
    this.streams.clear();
  }

  status() {
    const out: Record<string, any> = {};
    for (const [sym, s] of this.streams) out[sym] = s.getStatus();
    return out;
  }
}
