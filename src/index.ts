import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import { serve } from "@hono/node-server";
import productsRoutes from "./routes/dashboard/products/index.js";

const app = new OpenAPIHono();

app.doc("/docs/json", {
    openapi: "3.0.3",
    info: {
        title: "Cartiva API",
        version: "1.0.0",
        description: "API documentation for the dashboard (products)",
    },
});

app.get("/docs", swaggerUI({ url: "/docs/json" }));

app.get("/", (c) => {
    return c.json({
        message: "Cartiva API",
        version: "1.0.0",
        status: "running",
        docs: "/docs"
    });
});

app.get("/health", (c) => {
    return c.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.route("/dashboard", productsRoutes);

serve({ fetch: app.fetch, port: 3000 }, () => {
    console.log("Server is running on http://localhost:3000");
});
