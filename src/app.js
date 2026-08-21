import express from "express";
import cors from "cors";
import helmet from "helmet";

import chatRoutes from "./routes/chat.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import summarizeRoutes from "./routes/summarize.routes.js";

import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: true
  })
);

app.use(
  express.json({
    limit: "1mb"
  })
);

app.get(
  "/health",
  (req, res) => {
    res.json({
      status: "ok",
      service:
        "ai-integration-backend"
    });
  }
);

app.use(
  "/chat",
  chatRoutes
);

app.use(
  "/conversations",
  conversationRoutes
);

app.use(
  "/summarize",
  summarizeRoutes
);

app.use(notFound);

app.use(errorHandler);

export default app;