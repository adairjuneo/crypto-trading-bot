import ccxt from "ccxt";
import WebSocket from "ws";
import { env } from "@/env";

// const apiKey = process.env.BINANCE_API_KEY;
// const apiSecret = process.env.BINANCE_API_SECRET;
// const apiUrl = process.env.BINANCE_API_URL;

// Instância do CCXT configurada para Spot Testnet
export const binance = new ccxt.binance({
  apiKey: env.BINANCE_API_KEY,
  secret: env.BINANCE_API_SECRET,
  enableRateLimit: true,
  options: {
    defaultType: "spot",
  },
});

// Override da URL base para Testnet
binance.urls["api"] = {
  public: `${env.BINANCE_API_URL}/api`,
  private: `${env.BINANCE_API_URL}/api`,
};

// Função para pegar preço atual (REST)
export async function getTickerPrice(symbol: string) {
  return await binance.fetchTicker(symbol);
}

// Função para conectar ao WebSocket e acompanhar trades em tempo real
export function connectTickerStream(symbol: string, onMessage: (data: any) => void) {
  const wsUrl = `wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@trade`;

  const ws = new WebSocket(wsUrl);

  ws.on("open", () => {
    console.log(`[WS] Conectado ao stream de ${symbol}`);
  });

  ws.on("message", (msg) => {
    const data = JSON.parse(msg.toString());
    onMessage(data);
  });

  ws.on("close", () => {
    console.log("[WS] Conexão fechada");
  });

  ws.on("error", (err) => {
    console.error("[WS] Erro:", err);
  });

  return ws;
}
