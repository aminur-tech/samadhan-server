import cors from "cors";
import express from "express";
import  helmet from "helmet";
import  morgan from "morgan";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import apiRoutes from "./routes";
import expressListEndpoints from "express-list-endpoints";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan(env.NODE_ENV === "development" ? "dev" : "combined"));

  app.use("/api", apiRoutes);
  
  app.get("/", (_, res) => {
  const routes = expressListEndpoints(app).map((route) => ({
    methods: route.methods,
    path: route.path,
  }));

  res.json({
    name: "Samadhan API",
    routes,
  });
});

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
