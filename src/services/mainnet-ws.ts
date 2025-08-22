import WebSocket from "ws";
import { EventEmitter } from "node:events";

export type PriceUpdate = {
  symbol: string;
  price: number;
  ts: number;
};

export class MainnetPriceStream extends EventEmitter {
  private ws?: WebSocket;
  private symbols: string[];

  constructor(symbols: string[]) {
    super();
    this.symbols = symbols;
  }

  start() {
    for (const symbol of this.symbols) {
      this.connect(symbol);
    }
  }

  private connect(symbol: string) {
    const url = `wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@trade`;
    const ws = new WebSocket(url);

    ws.on("open", () => {
      console.log(`[WS] Conectado ao preço de ${symbol}`);
    });

    ws.on("message", (msg) => {
      const data = JSON.parse(msg.toString());
      this.emit("price", <PriceUpdate>{
        symbol,
        price: Number(data.p),
        ts: data.T,
      });
    });

    ws.on("error", (err) => {
      console.error(`[WS] Erro no stream de ${symbol}:`, err);
      ws.close();
    });

    ws.on("close", () => {
      console.log(`[WS] Conexão fechada para ${symbol}, reconectando em 5s`);
      setTimeout(() => this.connect(symbol), 5000);
    });

    this.ws = ws;
  }

  stop() {
    this.ws?.close();
  }
}
