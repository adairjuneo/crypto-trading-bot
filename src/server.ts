import Fastify from "fastify";
import websocket from "@fastify/websocket";
import prismaPlugin from "./db/prisma";
// import marketPlugin from "./plugins/market";
import botPlugin from "./plugins/bot";
import binancePlugin from "./plugins/binance";
import mainnetMarket from "./plugins/mainnet-market";

import { createTrade } from "./routes/create-trade";
import { makeBotRoutes } from "./routes/make-bot";
import { tradingRoutes } from "./routes/make-tradings";
import { getMarketTicker } from "./routes/get-market-ticker";
import { webSocketPriceRoutes } from "./routes/web-socket-price";

export async function buildServer() {
  const server = Fastify({
    logger: {
      transport: {
        target: "pino-pretty",
      },
    },
  });

  await server.register(websocket);
  await server.register(botPlugin);
  await server.register(prismaPlugin);
  // await server.register(marketPlugin);
  await server.register(mainnetMarket);
  await server.register(binancePlugin);

  // Health check endpoint for Docker
  server.get("/health", async () => {
    try {
      // Check database connection
      await server.prisma.$queryRaw`SELECT 1`;

      return {
        status: "healthy",
        timestamp: new Date().toISOString(),
        services: {
          database: "connected",
          priceStream: server.priceStream ? "running" : "stopped"
        }
      };
    } catch (error) {
      server.log.error(error, "Health check failed");
      throw new Error("Service unhealthy");
    }
  });

  server.get("/api/stream/status", async () => server.market.status());
  await server.register(createTrade, { prefix: "/api/trades" });
  await server.register(makeBotRoutes, { prefix: "/api/bot" });
  await server.register(tradingRoutes, { prefix: "/api/trading" });
  await server.register(getMarketTicker, { prefix: "/api/market" });
  await server.register(webSocketPriceRoutes, { prefix: "/api/ws" });

  return server;
}
