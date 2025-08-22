import { FastifyInstance } from "fastify";

export const createTrade = async (server: FastifyInstance) => {
  server.get("/", async () => {
    return server.prisma.trade.findMany();
  });

  server.post("/", async (request) => {
    const body = request.body as {
      symbol: string;
      side: string;
      amount: number;
      price: number;
    };

    return server.prisma.trade.create({
      data: body,
    });
  });
}
