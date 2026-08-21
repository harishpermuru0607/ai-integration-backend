import { z } from "zod";
import {
  createConversation,
  conversationExists,
  addMessage,
  getLLMHistory
} from "../services/conversation.service.js";

import {
  generateResponse,
  streamResponse
} from "../services/ai.service.js";

const chatSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "message is required")
    .max(10000),

  conversation_id: z
    .string()
    .uuid()
    .optional(),

  stream: z
    .boolean()
    .optional()
    .default(false)
});

export async function chat(req, res, next) {
  try {
    const parsed =
      chatSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: parsed.error.flatten()
      });
    }

    const {
      message,
      conversation_id,
      stream
    } = parsed.data;

    let conversationId =
      conversation_id;

    if (conversationId) {
      const exists =
        await conversationExists(
          conversationId
        );

      if (!exists) {
        return res.status(404).json({
          error: "Conversation not found"
        });
      }
    } else {
      conversationId =
        await createConversation();
    }

    await addMessage(
      conversationId,
      "user",
      message
    );

    const history =
      await getLLMHistory(
        conversationId
      );

    if (stream) {
      return handleStreamingChat(
        req,
        res,
        conversationId,
        history
      );
    }

    try {
      const response =
        await generateResponse(
          history
        );

      await addMessage(
        conversationId,
        "assistant",
        response
      );

      return res.json({
        conversation_id:
          conversationId,
        response
      });
    } catch (error) {
      console.error(
        "LLM request failed:",
        error
      );

      const fallback =
        "I'm sorry, but the AI service is temporarily unavailable. Please try again shortly.";

      return res.status(503).json({
        conversation_id:
          conversationId,
        response: fallback,
        fallback: true
      });
    }
  } catch (error) {
    next(error);
  }
}

async function handleStreamingChat(
  req,
  res,
  conversationId,
  history
) {
  res.setHeader(
    "Content-Type",
    "text/event-stream"
  );

  res.setHeader(
    "Cache-Control",
    "no-cache, no-transform"
  );

  res.setHeader(
    "Connection",
    "keep-alive"
  );

  res.setHeader(
    "X-Accel-Buffering",
    "no"
  );

  res.flushHeaders();

  const abortController = new AbortController();
  let clientDisconnected = false;
  const disconnect = () => {
    if (!res.writableEnded) {
      clientDisconnected = true;
      abortController.abort();
    }
  };

  req.once("aborted", disconnect);
  res.once("close", disconnect);

  try {
    const completeResponse = await streamResponse(
      history,
      async (chunk) => {
        if (clientDisconnected) {
          return;
        }

        res.write("event: token\n");
        res.write(`data: ${JSON.stringify({ token: chunk })}\n\n`);
      },
      abortController.signal
    );

    if (
      completeResponse.length > 0 &&
      !clientDisconnected
    ) {
      await addMessage(
        conversationId,
        "assistant",
        completeResponse
      );

      res.write("event: done\n");
      res.write(`data: ${JSON.stringify({ conversation_id: conversationId })}\n\n`);
    }
  } catch (error) {
    console.error(
      "Streaming LLM error:",
      error
    );

    if (!clientDisconnected) {
      res.write("event: error\n");
      res.write(`data: ${JSON.stringify({ error: "The AI service is temporarily unavailable." })}\n\n`);
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}