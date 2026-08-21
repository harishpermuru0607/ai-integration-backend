import {
  getConversation,
  deleteConversation
} from "../services/conversation.service.js";
import { z } from "zod";

const conversationIdSchema = z.string().uuid();

function parseConversationId(value) {
  const parsed = conversationIdSchema.safeParse(value);

  return parsed.success ? parsed.data : null;
}

export async function getConversationById(
  req,
  res,
  next
) {
  try {
    const id = parseConversationId(req.params.id);

    if (!id) {
      return res.status(400).json({ error: "Invalid conversation ID" });
    }

    const conversation =
      await getConversation(id);

    if (!conversation) {
      return res.status(404).json({
        error: "Conversation not found"
      });
    }

    return res.json(conversation);
  } catch (error) {
    next(error);
  }
}

export async function deleteConversationById(
  req,
  res,
  next
) {
  try {
    const id = parseConversationId(req.params.id);

    if (!id) {
      return res.status(400).json({ error: "Invalid conversation ID" });
    }

    const deleted =
      await deleteConversation(id);

    if (!deleted) {
      return res.status(404).json({
        error: "Conversation not found"
      });
    }

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}