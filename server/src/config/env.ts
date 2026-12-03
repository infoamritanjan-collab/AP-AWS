import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../..');

// Load .env from project root first, then server/.env if present
dotenv.config({ path: path.join(projectRoot, '.env') });
dotenv.config({ path: path.join(projectRoot, 'server', '.env') });

export interface AppConfig {
  port: number;
  nodeEnv: string;
  geminiApiKey: string;
  geminiModel: string;
  databasePath: string;
  clientOrigin: string;
}

export function loadConfig(): AppConfig {
  const rawDbPath = process.env.DATABASE_PATH || './data/careerpilot.db';
  const databasePath =
    rawDbPath === ':memory:' || path.isAbsolute(rawDbPath)
      ? rawDbPath
      : path.resolve(projectRoot, rawDbPath);

  return {
    port: Number(process.env.PORT || 5001),
    nodeEnv: process.env.NODE_ENV || 'development',
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim(),
    databasePath,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  };
}

export const envConfig = loadConfig();
