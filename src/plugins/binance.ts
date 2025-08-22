import fastifyPlugin from "fastify-plugin";
import { BinanceClient } from "../services/binance-client";
import { env } from "@/env";

declare module "fastify" {
  interface FastifyInstance {
    binance: BinanceClient;
  }
}

export default fastifyPlugin(async (fastify) => {
  const client = new BinanceClient(
    env.BINANCE_API_KEY,
    env.BINANCE_API_SECRET,
    env.BINANCE_API_URL,
  );

  fastify.decorate("binance", client);
});
