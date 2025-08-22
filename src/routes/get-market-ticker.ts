import { FastifyInstance } from "fastify";
import { getTickerPrice } from "../services/binance-service";

export const getMarketTicker = async (app: FastifyInstance) => {
  app.get("/ticker/:symbol", async (request, reply) => {
    const { symbol } = request.params as { symbol: string };
    try {
      const ticker = await getTickerPrice(symbol.toUpperCase());
      return { success: true, ticker };
    } catch (err) {
      app.log.error(err);
      return reply.status(500).send({ success: false, error: "Erro ao buscar ticker" });
    }
  });
}
