import express from "express";
import { app } from "./app.js";

/** Local entry point (`pnpm dev`). Never runs on Lambda. */
const port = Number(process.env.PORT ?? 3000);
const webOrigin = "http://localhost:5173";

const server = express();

// On AWS, API Gateway answers CORS (infra/lib/api-stack.ts). Locally, allow only the Vite app.
server.use((req, res, next) => {
  res.vary("Origin");
  if (req.get("Origin") === webOrigin) {
    res.set({
      "Access-Control-Allow-Origin": webOrigin,
      "Access-Control-Allow-Headers":
        "Authorization, Content-Type, Accept-Language, X-Store-Id, X-Market",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE",
    });
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
  }
  next();
});
server.use(app);

server.listen(port, (error) => {
  if (error) throw error;
  console.log(`API: http://localhost:${port}/v1/health`);
});
