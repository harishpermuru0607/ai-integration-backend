import express from "express";

import {
  getConversationById,
  deleteConversationById
} from "../controllers/conversation.controller.js";

const router = express.Router();

router.get(
  "/:id",
  getConversationById
);

router.delete(
  "/:id",
  deleteConversationById
);

export default router;