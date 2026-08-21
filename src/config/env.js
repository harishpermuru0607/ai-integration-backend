import dotenv from "dotenv";

dotenv.config();

function getNumber(name, defaultValue) {
  const value = process.env[name];

  if (value === undefined) {
    return defaultValue;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${name} must be a valid number`);
  }

  return parsed;
}

export const config = {
  port: getNumber("PORT", 3000),

  nodeEnv: process.env.NODE_ENV || "development",

  databaseUrl: process.env.DATABASE_URL,

  llmProvider: (process.env.LLM_PROVIDER || "openai").toLowerCase(),

  openaiApiKey: process.env.OPENAI_API_KEY,

  openaiModel: process.env.OPENAI_MODEL || "gpt-5.5",

  systemPrompt:
    process.env.AI_SYSTEM_PROMPT ||
    "You are a helpful AI assistant.",

  aiTimeoutMs: getNumber("AI_TIMEOUT_MS", 30000),

  aiMaxRetries: getNumber("AI_MAX_RETRIES", 3),

  aiInitialRetryDelayMs: getNumber(
    "AI_INITIAL_RETRY_DELAY_MS",
    500
  ),

  rateLimitCapacity: getNumber(
    "RATE_LIMIT_CAPACITY",
    10
  ),

  rateLimitRefillRate: getNumber(
    "RATE_LIMIT_REFILL_RATE",
    2
  ),

  queueConcurrency: getNumber(
    "QUEUE_CONCURRENCY",
    3
  ),

  queueMaxSize: getNumber(
    "QUEUE_MAX_SIZE",
    100
  )
};

if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

if (!Number.isInteger(config.queueConcurrency) || config.queueConcurrency < 1) {
  throw new Error("QUEUE_CONCURRENCY must be a positive integer");
}

if (!Number.isInteger(config.queueMaxSize) || config.queueMaxSize < 1) {
  throw new Error("QUEUE_MAX_SIZE must be a positive integer");
}

if (config.llmProvider !== "openai") {
  throw new Error(`Unsupported LLM_PROVIDER: ${config.llmProvider}`);
}

if (
  config.llmProvider === "openai" &&
  (!config.openaiApiKey ||
    config.openaiApiKey === "your_openai_api_key")
) {
  throw new Error(
    "OPENAI_API_KEY is required when LLM_PROVIDER=openai"
  );
}