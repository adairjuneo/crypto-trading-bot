import { FastifyInstance } from "fastify";

export const makeBotRoutes = async (app: FastifyInstance) => {
  app.post("/start", async () => {
    app.bot.start();
    return { ok: true, message: "Bot iniciado" };
  });

  app.post("/stop", async () => {
    app.bot.stop();
    return { ok: true, message: "Bot parado" };
  });

  app.get("/status", async () => {
    return app.bot.status();
  });
}
