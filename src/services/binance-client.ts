import crypto from "node:crypto";

export class BinanceClient {
  private apiKey: string;
  private apiSecret: string;
  private baseUrl: string;

  constructor(apiKey: string, apiSecret: string, baseUrl: string) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.baseUrl = baseUrl;
  }

  private getSignature(queryString: string): string {
    return crypto
      .createHmac("sha256", this.apiSecret)
      .update(queryString)
      .digest("hex");
  }

  private async request<T>(
    method: "GET" | "POST" | "DELETE",
    path: string,
    params: Record<string, any> = {},
    isSigned = false
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);

    if (method === "GET" && Object.keys(params).length > 0) {
      Object.entries(params).forEach(([key, value]) =>
        url.searchParams.append(key, String(value))
      );
    }

    let body: string | undefined = undefined;
    if (method !== "GET" && Object.keys(params).length > 0) {
      body = new URLSearchParams(params).toString();
    }

    if (isSigned) {
      const timestamp = Date.now().toString();
      const query = new URLSearchParams({ ...params, timestamp }).toString();
      const signature = this.getSignature(query);
      url.search = `${query}&signature=${signature}`;
    }

    const res = await fetch(url.toString(), {
      method,
      headers: {
        "X-MBX-APIKEY": this.apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Binance API error: ${res.status} - ${err}`);
    }

    return res.json() as Promise<T>;
  }

  // ✅ Métodos públicos
  async ping() {
    return this.request("GET", "/api/v3/ping");
  }

  async getServerTime() {
    return this.request<{ serverTime: number }>("GET", "/api/v3/time");
  }

  async getAccountInfo() {
    return this.request("GET", "/api/v3/account", {}, true);
  }

  async placeOrder(params: {
    symbol: string;
    side: "BUY" | "SELL";
    type: "MARKET" | "LIMIT";
    quantity: string;
    price?: string;
  }) {
    return this.request("POST", "/api/v3/order", params, true);
  }

  async getOpenOrders(symbol?: string) {
    return this.request("GET", "/api/v3/openOrders", symbol ? { symbol } : {}, true);
  }

  async cancelOrder(symbol: string, orderId: number) {
    return this.request("DELETE", "/api/v3/order", { symbol, orderId }, true);
  }
}
