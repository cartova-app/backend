import { z, createRoute } from "@hono/zod-openapi";
import { singleProductResponseSchema } from "../../../schemas/dashboard/products/singleProductSchema.js";

export const getProductByIdRoute = createRoute({
    method: "get",
    path: "/dashboard/products/{id}",
    tags: ["Products"],
    description: "Retrieve details of a specific product using its UUID.",
    request: {
        params: z.object({
            id: z
                .uuid()
                .openapi({ example: "1b4db7eb-4057-5ddf-91e0-36dec72071f5" }),
        }),
    },
    responses: {
        200: {
            description: "Single product details",
            content: {
                "application/json": {
                    schema: singleProductResponseSchema,
                },
            },
        },
        404: { description: "Product not found" },
        500: { description: "Internal server error" },
    },
});
