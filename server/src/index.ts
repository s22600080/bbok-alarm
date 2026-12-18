import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { Store } from './db.js';
import { createProvider } from './image.js';

const cfg = loadConfig();
const store = new Store(cfg.dbPath);
const app = createApp({ cfg, store, provider: createProvider(cfg) });

function purge() {
  const n = store.purgeInactive(Date.now() - cfg.deviceRetentionDays * 24 * 60 * 60 * 1000);
  if (n > 0) console.log(`purged ${n} inactive device(s)`);
}
purge();
setInterval(purge, 24 * 60 * 60 * 1000).unref();

const server = serve({ fetch: app.fetch, port: cfg.port }, (info) => {
  console.log(`ppyok-server listening on :${info.port} (image provider: ${cfg.imageProvider})`);
});

function shutdown() {
  server.close(() => {
    store.close();
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
