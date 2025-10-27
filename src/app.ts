import { OpenAPIHono } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import productsRoutes from "./routes/dashboard/products/router.js";

const app = new OpenAPIHono();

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
        theme: "default",
        pageTitle: "Cartova API Docs",
    })
);

app.get("/", c => c.redirect("/docs"));

app.route("/", productsRoutes);

export default app;
