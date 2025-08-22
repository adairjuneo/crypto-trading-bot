import WebSocket from "ws";
import { EventEmitter } from "node:events";

export type PriceUpdate = {
  symbol: string;
  price: number;
  ts: number;
};

type TradeEvent = { p: string; T: number };
type KlineEvent = {
  e: "kline";
  E: number;
  s: string;
  k: {
    t: number;
    T: number;
    s: string;
    i: string;
    o: string;
    c: string;
    h: string;
    l: string;
    v: string;
    x: boolean;
  };
};

export type PriceTick = { symbol: string; price: number; ts: number };
export type CandleClose = {
  symbol: string;
  interval: string;
  openTime: number;
  closeTime: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  isFinal: boolean;
};

export class MainnetPriceStream extends EventEmitter {
  private ws?: WebSocket;
  private symbols: string[];
  // private symbols: string[];
  private interval: string;
  private tradeSockets = new Map<string, WebSocket>();
  private klineSockets = new Map<string, WebSocket>();

  constructor(symbols: string[], interval = "1m") {
    super();
    this.symbols = symbols;
    this.interval = interval;
  }

  start() {
    for (const symbol of this.symbols) {
      this.connectTrade(symbol);
      this.connectKline(symbol, this.interval);
    }
  }

  private connectTrade(symbol: string) {
    const url = `wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@trade`;
    const ws = new WebSocket(url);

    ws.on("open", () => console.log(`[WS] trade aberto: ${symbol}`));

    // ws.on("message", (msg) => {
    //   const data = JSON.parse(msg.toString());
    //   this.emit("price", <PriceUpdate>{
    //     symbol,
    //     price: Number(data.p),
    //     ts: data.T,
    //   });
    // });

    ws.on("message", (raw) => {
      const data = JSON.parse(raw.toString()) as TradeEvent;
      const tick: PriceTick = {
        symbol,
        price: Number(data.p),
        ts: data.T,
      };
      this.emit("price", tick);
    });

    // ws.on("close", () => {
    //   console.log(`[WS] Conexão fechada para ${symbol}, reconectando em 5s`);
    //   setTimeout(() => this.connect(symbol), 5000);
    // });

    ws.on("close", () => {
      console.log(`[WS] trade fechado: ${symbol} (reconecta em 5s)`);
      setTimeout(() => this.connectTrade(symbol), 5000);
    });

    ws.on("error", (err) => {
      console.error(`[WS] trade erro no stream de ${symbol}:`, err);
      ws.close();
    });

    this.tradeSockets.set(symbol, ws);
  }

  private connectKline(symbol: string, interval: string) {
    const url = `wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@kline_${interval}`;
    const ws = new WebSocket(url);

    ws.on("open", () => console.log(`[WS] kline ${interval} aberto: ${symbol}`));

    ws.on("message", (raw) => {
      const data = JSON.parse(raw.toString()) as KlineEvent;
      if (data?.e !== "kline") return;
      const k = data.k;
      const candle: CandleClose = {
        symbol: k.s,
        interval: k.i,
        openTime: k.t,
        closeTime: k.T,
        o: Number(k.o),
        h: Number(k.h),
        l: Number(k.l),
        c: Number(k.c),
        v: Number(k.v),
        isFinal: k.x,
      };
      this.emit("kline", candle);
    });

    ws.on("close", () => {
      console.log(`[WS] kline ${interval} fechado: ${symbol} (reconecta em 5s)`);
      setTimeout(() => this.connectKline(symbol, interval), 5000);
    });

    ws.on("error", (err) => {
      console.error(`[WS] kline erro no stream de ${symbol}:`, err);
      ws.close()
    });

    this.klineSockets.set(symbol, ws);
  }

  stop() {
    this.ws?.close();
  }
}
