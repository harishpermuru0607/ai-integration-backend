import { query } from "../db/pool.js";
import { randomUUID } from "crypto";

export async function createConversation() {
  const id = randomUUID();

  await query(
    `
      INSERT INTO conversations (id)
      VALUES ($1)
    `,
    [id]
  );

  return id;
}

export async function conversationExists(
  conversationId
) {
  const result = await query(
    `
      SELECT id
      FROM conversations
      WHERE id = $1
    `,
    [conversationId]
  );

  return result.rowCount > 0;
}

export async function getConversation(
  conversationId
) {
  const conversationResult =
    await query(
      `
        SELECT id, created_at, updated_at
        FROM conversations
        WHERE id = $1
      `,
      [conversationId]
    );

  if (conversationResult.rowCount === 0) {
    return null;
  }

  const messagesResult = await query(
    `
      SELECT
        id,
        role,
        content,
        created_at
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
    `,
    [conversationId]
  );

  return {
    id: conversationResult.rows[0].id,
    created_at:
      conversationResult.rows[0].created_at,
    updated_at:
      conversationResult.rows[0].updated_at,
    messages: messagesResult.rows
  };
}

export async function addMessage(
  conversationId,
  role,
  content
) {
  const result = await query(
    `
      INSERT INTO messages (
        conversation_id,
        role,
        content
      )
      VALUES ($1, $2, $3)
      RETURNING id, role, content, created_at
    `,
    [
      conversationId,
      role,
      content
    ]
  );

  await query(
    `
      UPDATE conversations
      SET updated_at = NOW()
      WHERE id = $1
    `,
    [conversationId]
  );

  return result.rows[0];
}

export async function deleteConversation(
  conversationId
) {
  const result = await query(
    `
      DELETE FROM conversations
      WHERE id = $1
      RETURNING id
    `,
    [conversationId]
  );

  return result.rowCount > 0;
}

export async function getLLMHistory(
  conversationId
) {
  const result = await query(
    `
      SELECT role, content
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
    `,
    [conversationId]
  );

  return result.rows.map((message) => ({
    role: message.role,
    content: message.content
  }));
}