import { z } from "zod";
import {
  summarizeText
} from "../services/ai.service.js";

const summarizeSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "text is required")
    .max(50000)
});

export async function summarize(
  req,
  res,
  next
) {
  try {
    const parsed =
      summarizeSchema.safeParse(
        req.body
      );

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: parsed.error.flatten()
      });
    }

    try {
      const summary =
        await summarizeText(
          parsed.data.text
        );

      return res.json({
        summary
      });
    } catch (error) {
      console.error(
        "Summarization failed:",
        error
      );

      return res.status(503).json({
        error:
          "The AI service is temporarily unavailable.",
        fallback: true
      });
    }
  } catch (error) {
    next(error);
  }
}