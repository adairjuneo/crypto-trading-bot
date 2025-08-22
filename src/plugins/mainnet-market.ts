import fp from "fastify-plugin";
import { MainnetPriceStream } from "../services/mainnet-ws";

export default fp(async (fastify) => {
  const symbols = (process.env.SYMBOLS || "BTCUSDT").split(",").map(s => s.trim());
  const stream = new MainnetPriceStream(symbols);

  stream.start();
  fastify.decorate("priceStream", stream);

  // WS para o frontend
  fastify.get("/ws/price", { websocket: true }, (connection /* SocketStream */) => {
    const onPrice = (update: any) => {
      try {
        connection.send(JSON.stringify({ type: "price", data: update }));
      } catch { }
    };

    stream.on("price", onPrice);

    connection.on("close", () => {
      stream.off("price", onPrice);
    });
  });

  fastify.addHook("onClose", async () => {
    stream.stop();
  });
});

declare module "fastify" {
  interface FastifyInstance {
    priceStream: MainnetPriceStream;
  }
}
