import type { FastifyInstance } from "fastify";

export const tradingRoutes = async (fastify: FastifyInstance) => {
  fastify.get("/ping", async () => {
    return fastify.binance.ping();
  });

  fastify.get("/time", async () => {
    return fastify.binance.getServerTime();
  });

  fastify.get("/account", async () => {
    return fastify.binance.getAccountInfo();
  });

  fastify.post("/order", async (request) => {
    const { symbol, side, type, quantity, price } = request.body as any;
    return fastify.binance.placeOrder({ symbol, side, type, quantity, price });
  });
}
