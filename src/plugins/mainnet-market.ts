import fastifyPlugin from "fastify-plugin";
import { MainnetPriceStream } from "../services/mainnet-ws";
import { env } from "@/env";
import { EventEmitter } from "events";

declare module "fastify" {
  interface FastifyInstance {
    priceStream: MainnetPriceStream;
    eventBus: EventEmitter;
  }
}

export default fastifyPlugin(async (fastify) => {
  const symbols = env.SYMBOLS.split(",").map(s => s.trim());
  const interval = env.INTERVAL;
  const stream = new MainnetPriceStream(symbols, interval);
  const eventBus = new EventEmitter();

  fastify.decorate("priceStream", stream);
  fastify.decorate("eventBus", eventBus);
  // fastify.decorate("priceStream", stream);

  // Debounce por símbolo (1 gravação/símbolo a cada ~1s)
  const lastPersist: Record<string, number> = {};

  stream.on("price", async (tick) => {
    fastify.websocketServer.clients.forEach((client: any) => {
      if (client.readyState === 1) {
        client.send(JSON.stringify({ type: "price", data: tick }));
      }
    });

    const now = Date.now();
    if (!lastPersist[tick.symbol] || now - lastPersist[tick.symbol] > 1000) {
      lastPersist[tick.symbol] = now;
      try {
        await fastify.prisma.price.upsert({
          where: { symbol_ts: { symbol: tick.symbol, ts: BigInt(tick.ts) } },
          update: { price: tick.price.toString() },
          create: {
            symbol: tick.symbol,
            ts: BigInt(tick.ts),
            price: tick.price.toString(),
          },
        });
      } catch (err) {
        fastify.log.error({ err }, "Falha ao persistir Price");
      }
    }
  });

  // Opcional: emitir candle final para outras partes do app (estratégia)
  stream.on("kline", async (candle) => {
    if (candle.isFinal) {
      try {
        await fastify.prisma.candle.upsert({
          where: {
            symbol_interval_openTime: {
              symbol: candle.symbol,
              interval: candle.interval,
              openTime: BigInt(candle.openTime),
            },
          },
          update: {
            closeTime: BigInt(candle.closeTime),
            open: candle.o.toString(),
            high: candle.h.toString(),
            low: candle.l.toString(),
            close: candle.c.toString(),
            volume: candle.v.toString(),
            isFinal: true,
          },
          create: {
            symbol: candle.symbol,
            interval: candle.interval,
            openTime: BigInt(candle.openTime),
            closeTime: BigInt(candle.closeTime),
            open: candle.o.toString(),
            high: candle.h.toString(),
            low: candle.l.toString(),
            close: candle.c.toString(),
            volume: candle.v.toString(),
            // Re-emitir internamente para a estratégia
          }
        });

        // Re-emitir internamente para a estratégia
        fastify.eventBus.emit("candle:final", candle);
        // fastify.emit("candle:final", candle);
      } catch (err) {
        fastify.log.error({ err }, "Falha ao persistir Candle final");
      }
    }
  });

  stream.start();
  // fastify.decorate("priceStream", stream);

  // WS para o frontend
  fastify.get("/ws/price", { websocket: true }, (connection /* SocketStream */) => {
    // const onPrice = (update: any) => {
    //   try {
    //     connection.send(JSON.stringify({ type: "price", data: update }));
    //   } catch { }
    // };

    // stream.on("price", onPrice);

    // connection.on("close", () => {
    //   stream.off("price", onPrice);
    // });

    // Apenas mantém a conexão aberta; os 'price' são broadcast acima
    connection.on("close", () => { });
  });

  fastify.addHook("onClose", async () => {
    stream.stop();
  });
});
