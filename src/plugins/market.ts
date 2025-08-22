import fastifyPlugin from "fastify-plugin";
import { MarketStream } from "../services/market-stream";
import { PrismaClient } from "@prisma/client";
import { env } from "@/env";

declare module "fastify" {
  interface FastifyInstance {
    market: import("../services/market-stream").MarketStream;
  }
}

export default fastifyPlugin(async (app) => {
  const prisma = app.prisma as unknown as PrismaClient; // já registrado no plugin de prisma
  const symbols = env.SYMBOLS.split(",").map(s => s.trim()).filter(Boolean);
  const interval = env.INTERVAL;

  const market = new MarketStream(prisma, symbols, interval);
  market.start();

  app.decorate("market", market);

  app.addHook("onClose", async () => {
    market.stop();
  });
});
