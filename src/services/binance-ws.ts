import WebSocket from "ws";
import { EventEmitter } from "node:events";

type KlineEvent = {
  e: "kline";
  E: number;
  s: string;
  k: {
    t: number; // open time
    T: number; // close time
    s: string; // symbol
    i: string; // interval
    f: number; // first trade id
    L: number; // last trade id
    o: string; // open
    c: string; // close
    h: string; // high
    l: string; // low
    v: string; // volume
    n: number; // number of trades
    x: boolean; // is this kline closed?
    q: string; // quote asset volume
    V: string; // taker buy base asset volume
    Q: string; // taker buy quote asset volume
    B: string; // ignore
  };
};

export interface StreamStatus {
  url: string;
  connected: boolean;
  lastPong?: number;
  lastMessage?: number;
  reconnects: number;
}

export class BinanceWsStream extends EventEmitter {
  private ws?: WebSocket;
  private url: string;
  private heartbeatTimer?: NodeJS.Timeout;
  private reconnectTimer?: NodeJS.Timeout;
  private reconnects = 0;
  private status: StreamStatus;

  constructor(url: string) {
    super();
    this.url = url;
    this.status = { url, connected: false, reconnects: 0 };
  }

  connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return;

    this.ws = new WebSocket(this.url);

    this.ws.on("open", () => {
      this.status.connected = true;
      this.emit("open");
      this.startHeartbeat();
    });

    this.ws.on("pong", () => {
      this.status.lastPong = Date.now();
    });

    this.ws.on("message", (raw) => {
      this.status.lastMessage = Date.now();
      try {
        const data = JSON.parse(raw.toString());
        this.emit("raw", data);

        // emit kline final e parcial
        if (data?.e === "kline") {
          this.emit("kline", data as KlineEvent);
        }
      } catch {
        // ignore parse error
      }
    });

    this.ws.on("close", () => {
      this.status.connected = false;
      this.emit("close");
      this.stopHeartbeat();
      this.scheduleReconnect();
    });

    this.ws.on("error", (err) => {
      this.emit("error", err);
      this.status.connected = false;
      this.stopHeartbeat();
      // erro → desconecta e agenda reconnect
      try { this.ws?.close(); } catch { }
    });
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (!this.ws) return;
      if (this.ws.readyState !== WebSocket.OPEN) return;
      try {
        this.ws.ping();
        // se não recebemos pong em 20s, forçar reconnect
        const lastPong = this.status.lastPong ?? 0;
        if (Date.now() - lastPong > 20000 && lastPong !== 0) {
          this.ws.terminate();
        }
      } catch {
        // no-op
      }
    }, 10000);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = undefined;
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    const delay = Math.min(30000, 1000 * Math.pow(2, this.reconnects)); // exponencial até 30s
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      this.reconnects += 1;
      this.status.reconnects = this.reconnects;
      this.connect();
    }, delay);
  }

  disconnect() {
    this.stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }
    try { this.ws?.close(); } catch { }
  }

  getStatus(): StreamStatus {
    return { ...this.status };
  }
}
