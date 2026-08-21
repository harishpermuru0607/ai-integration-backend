import express from "express";

import {
  summarize
} from "../controllers/summarize.controller.js";

const router = express.Router();

router.post("/", summarize);

export default router;