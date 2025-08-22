import fastifyPlugin from "fastify-plugin";
import { TradingBot } from "../services/trading-bot";
import { env } from "@/env";

declare module "fastify" {
  interface FastifyInstance {
    bot: import("../services/trading-bot").TradingBot;
  }
}

export default fastifyPlugin(async (fastify) => {
  const symbols = env.SYMBOLS.split(",").map(s => s.trim());
  const bot = new TradingBot(fastify, symbols);

  fastify.decorate("bot", bot);

  fastify.addHook("onClose", async () => {
    bot.stop();
  });
});
