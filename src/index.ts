import type { Context } from "hono";
import { OpenAPIHono, z } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import { serve } from "@hono/node-server";
import { getAllProductsRoute } from "./routes/dashboard/products/allProducts.route.js";
import { getProductByIdRoute } from "./routes/dashboard/products/singleProduct.route.js";
import { createProductRoute } from "./routes/dashboard/products/newProduct.route.js";
import { createProductRequestSchema } from "./schemas/dashboard/products/newProductSchema.js";
import { singleProductRequestSchema } from "./schemas/dashboard/products/singleProductSchema.js";
import { getAllProducts } from "./services/dashboard/products.service.js";
import { zValidator } from "@hono/zod-validator";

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
    return c.json({ message: "Hello, World!" });
});

app.openapi(getAllProductsRoute, async (c: Context) => {
    const sample = getAllProducts();

    return c.json(sample);
});

app.openapi(getProductByIdRoute, async (c) => {
    // Run the validator manually inside the handler
    const validator = zValidator("param", singleProductRequestSchema);
    const res = await validator(c, async () => {});
    if (res) return res; // if invalid, return 400 automatically

    // Otherwise, continue
    const { id } = c.req.valid("param");
    const product = {
        id,
        title: "Dell G15 5510",
        description: "A very cool laptop",
        price: 15000,
        quantity: 15,
        images: "images/dell-g15-5510",
        store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
        creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
    };

    return c.json(product);
});

app.openapi(createProductRoute, async (c: Context) => {
    const validate = zValidator("json", createProductRequestSchema);
    const result = await validate(c, async () => {});
    if (result) return result;

    const body = c.req.validatedBody as z.infer<
        typeof createProductRequestSchema
    >;

    // Simulate DB writing
    const created = {
        id: "generated-uuid-v4-here",
        ...body,
        store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
        creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
    };

    return c.json(created, 201);
});

serve({ fetch: app.fetch, port: 3000 }, () => {
    console.log("Server is running on http://localhost:3000");
});
