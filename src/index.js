import { existsSync } from "node:fs";

// Локально змінні беруться з .env; у Docker вони передаються через docker-compose
if (existsSync(".env")) process.loadEnvFile(".env");

const { prisma } = await import("./db/prisma.js");
const { createApp } = await import("./app.js");

const port = Number(process.env.PORT) || 3000;
const server = createApp(prisma);

server.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
