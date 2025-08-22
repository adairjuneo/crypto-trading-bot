import type { FastifyInstance } from "fastify";

export const webSocketPriceRoutes = async (fastify: FastifyInstance) => {
  fastify.get(
    "/price",
    { websocket: true },
    (connection /* SocketStream */, req) => {
      const onPrice = (msg: any) => {
        try {
          connection.send(JSON.stringify({ type: "price", data: msg }));
        } catch {
          // ignore send errors
        }
      };

      const onOpen = (info: any) => {
        try {
          connection.send(JSON.stringify({ type: "stream_open", data: info }));
        } catch { }
      };

      const onClose = (info: any) => {
        try {
          connection.send(JSON.stringify({ type: "stream_close", data: info }));
        } catch { }
      };

      const onError = (err: any) => {
        try {
          connection.send(
            JSON.stringify({ type: "stream_error", data: err?.message || err })
          );
        } catch { }
      };

      fastify.market.on("price", onPrice);
      fastify.market.on("open", onOpen);
      fastify.market.on("close", onClose);
      fastify.market.on("error", onError);

      connection.on("close", () => {
        fastify.market.off("price", onPrice);
        fastify.market.off("open", onOpen);
        fastify.market.off("close", onClose);
        fastify.market.off("error", onError);
      });
    }
  );
};
