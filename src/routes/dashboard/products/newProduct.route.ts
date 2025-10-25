import { z, createRoute } from "@hono/zod-openapi";
import { singleProductResponseSchema } from "../../../schemas/dashboard/products/singleProductSchema.js";

export const createProductRoute = createRoute({
    method: "post",
    path: "/dashboard/products",
    tags: ["Products"],
    description: "Add a new product to the dashboard with required details.",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: z.object({
                        name: z.string().min(3).openapi({ example: "Eco Mug" }),
                        price: z
                            .number()
                            .positive()
                            .openapi({ example: 19.99 }),
                        description: z.string().optional().openapi({
                            example: "Reusable mug for hot and cold drinks",
                        }),
                    }),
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
