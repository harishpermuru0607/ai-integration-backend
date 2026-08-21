import OpenAI from "openai";
import { config } from "../config/env.js";
import { LLMProvider } from "./llmProvider.js";
import { withRetry } from "../utils/retry.js";

export class OpenAIProvider extends LLMProvider {
  constructor() {
    super();

    this.client = new OpenAI({
      apiKey: config.openaiApiKey,
      timeout: config.aiTimeoutMs
    });

    this.model = config.openaiModel;
  }

  async generateChatResponse(messages) {
    const response = await withRetry(
      () =>
        this.client.responses.create({
          model: this.model,
          instructions: config.systemPrompt,
          input: messages
        }),
      {
        maxRetries: config.aiMaxRetries,
        initialDelayMs: config.aiInitialRetryDelayMs
      }
    );

    return response.output_text;
  }

  async *streamChatResponse(messages, { signal } = {}) {
    const stream = await withRetry(
      () =>
        this.client.responses.create({
          model: this.model,
          instructions: config.systemPrompt,
          input: messages,
          stream: true
        }, { signal }),
      {
        maxRetries: config.aiMaxRetries,
        initialDelayMs: config.aiInitialRetryDelayMs
      }
    );

    for await (const event of stream) {
      if (
        event.type ===
        "response.output_text.delta"
      ) {
        yield event.delta;
      }
    }
  }

  async summarize(text) {
    const response = await withRetry(
      () =>
        this.client.responses.create({
          model: this.model,
          instructions:
            "Summarize the supplied text clearly and concisely. Preserve important facts.",
          input: text
        }),
      {
        maxRetries: config.aiMaxRetries,
        initialDelayMs: config.aiInitialRetryDelayMs
      }
    );

    return response.output_text;
  }
}