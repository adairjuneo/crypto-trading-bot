import { env } from "./env";
import { buildServer } from "./server";

async function main() {
  const server = await buildServer();

  server.listen({ port: env.PORT, host: "0.0.0.0" }, (err, address) => {
    if (err) {
      server.log.error(err);
      process.exit(1);
    }
    server.log.info(`🚀 Server listening at ${address}`);
  });
}

main();
