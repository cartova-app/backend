import { z, createRoute } from "@hono/zod-openapi";
import { singleProductResponseSchema } from "../../../schemas/dashboard/products/singleProductSchema.js";
import { createProductRequestSchema } from "../../../schemas/dashboard/products/newProductSchema.js";

export const createProductRoute = createRoute({
    method: "post",
    path: "/products",
    tags: ["Products"],
    description: "Add a new product to the dashboard with required details.",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: createProductRequestSchema,
                },
            },
            required: true,
        },
    },
    responses: {
        201: {
            description: "New product created successfully",
            content: {
                "application/json": {
                    schema: singleProductResponseSchema,
                },
            },
        },
        400: { description: "Invalid product data" },
    },
});
