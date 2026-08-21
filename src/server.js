import app from "./app.js";
import { config } from "./config/env.js";
import { pool } from "./db/pool.js";

async function startServer() {
  try {
    await pool.query(
      "SELECT 1"
    );

    console.log(
      "PostgreSQL connected"
    );

    app.listen(
      config.port,
      () => {
        console.log(
          `AI Integration Backend running on port ${config.port}`
        );

        console.log(
          `Environment: ${config.nodeEnv}`
        );

        console.log(
          `LLM provider: ${config.llmProvider}`
        );
      }
    );
  } catch (error) {
    console.error(
      "Failed to start server:",
      error
    );

    process.exit(1);
  }
}

startServer();