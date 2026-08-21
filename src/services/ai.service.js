import { config } from "../config/env.js";
import { AsyncQueue } from "../utils/asyncQueue.js";
import { TokenBucket } from "../utils/tokenBucket.js";
import { OpenAIProvider } from "../providers/openaiProvider.js";

const queue = new AsyncQueue({
  concurrency: config.queueConcurrency,
  maxSize: config.queueMaxSize
});

const tokenBucket = new TokenBucket({
  capacity: config.rateLimitCapacity,
  refillRate: config.rateLimitRefillRate
});

function createProvider() {
  switch (config.llmProvider) {
    case "openai":
      return new OpenAIProvider();

    default:
      throw new Error(
        `Unsupported LLM provider: ${config.llmProvider}`
      );
  }
}

const provider = createProvider();

export async function generateResponse(
  messages
) {
  return queue.add(async () => {
    await tokenBucket.waitForToken();

    return provider.generateChatResponse(
      messages
    );
  });
}

export async function streamResponse(
  messages,
  onChunk,
  signal
) {
  return queue.add(async () => {
    await tokenBucket.waitForToken();

    let completeResponse = "";
    const stream = await provider.streamChatResponse(messages, { signal });

    for await (const chunk of stream) {
      if (signal?.aborted) {
        break;
      }

      completeResponse += chunk;
      await onChunk(chunk);
    }

    return completeResponse;
  });
}

export async function summarizeText(
  text
) {
  return queue.add(async () => {
    await tokenBucket.waitForToken();

    return provider.summarize(text);
  });
}

export function getQueueStats() {
  return {
    queued: queue.size,
    active: queue.active
  };
}