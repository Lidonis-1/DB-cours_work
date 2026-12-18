import { createServer } from "node:http";
import { CreateRepository, UpdateRepository, DeleteRepository, ReadRepository, AnalyticsRepository } from "./repositories/index.js";
import { CreateService, UpdateService, DeleteService, ReadService, AnalyticsService } from "./services/index.js";
import { createRouter } from "./routes/index.js";

// Збирає застосунок: репозиторії -> сервіси -> роутер -> HTTP-сервер (без прослуховування порту)
export function createApp(prisma) {
  const router = createRouter({
    createService: new CreateService(new CreateRepository(prisma)),
    updateService: new UpdateService(new UpdateRepository(prisma)),
    deleteService: new DeleteService(new DeleteRepository(prisma)),
    readService: new ReadService(new ReadRepository(prisma)),
    analyticsService: new AnalyticsService(new AnalyticsRepository(prisma)),
  });

  return createServer((req, res) => {
    router.handle(req, res);
  });
}
