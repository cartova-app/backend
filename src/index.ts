import { OpenAPIHono } from "@hono/zod-openapi";
import { serve } from "@hono/node-server";
import { Scalar } from "@scalar/hono-api-reference";
import productsRoutes from "./routes/dashboard/products.routes.js";
import { honoLoggerMiddleware } from "./middlewares/logger.middleware.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.middleware.js";
import { successResponse } from "./utils/response.util.js";

const app = new OpenAPIHono();

// Global middleware: Request logging
app.use("*", honoLoggerMiddleware);

// Global error handler hook
app.onError(errorHandler);

// 404 Not Found handler
app.notFound(notFoundHandler);

app.doc("/docs/json", {
    openapi: "3.0.3",
    info: {
        title: "Cartova API",
        version: "1.0.0",
        description: "API documentation for the dashboard (products)",
    },
    servers: [
        {
            url: "http://localhost:3000",
            description: "Development server",
        },
    ],
});

app.get(
    "/docs",
    Scalar({
        url: "/docs/json",
        theme: "default", // optional
        pageTitle: "Cartova API Docs", // optional
    })
);

app.get("/", (c) => {
    return successResponse(c, {
        message: "Cartova API",
        version: "1.0.0",
        status: "running",
        docs: "/docs",
        openapi: "/docs/json",
    });
});

app.get("/health", (c) => {
    return successResponse(c, {
        status: "healthy",
    });
});

app.route("/", productsRoutes);

serve({ fetch: app.fetch, port: 3000 }, () => {
    console.log(" Server is running on http://localhost:3000");
    console.log(" API Documentation: http://localhost:3000/docs");
    console.log(" OpenAPI JSON: http://localhost:3000/docs/json");
    console.log(" Health Check: http://localhost:3000/health");
});
