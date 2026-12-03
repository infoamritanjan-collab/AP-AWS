import { GeminiClient } from './ai/index.js';
import { createApp } from './app.js';
import { envConfig } from './config/env.js';
import { createDatabase } from './database/db.js';

const db = createDatabase(envConfig.databasePath);
const ai = new GeminiClient(envConfig.geminiApiKey, envConfig.geminiModel);

const app = createApp({
  db,
  ai,
  enableRateLimit: true,
  serveClient: envConfig.nodeEnv === 'production',
});

app.listen(envConfig.port, () => {
  console.log(
    `CareerPilot API listening on http://localhost:${envConfig.port} (model: ${ai.getModelName()}, aiConfigured: ${ai.isConfigured()})`
  );
});
