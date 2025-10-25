import { createRoute, z } from "@hono/zod-openapi";
import { allProductsResponseSchema } from "../../../schemas/dashboard/products/allProductsSchame.js";

export const getAllProductsRoute = createRoute({
    method: "get",
    path: "/dashboard/products",
    tags: ["Products"],
    description:
        "Retrieve the complete list of products available in the dashboard.",
    responses: {
        200: {
            description: "List of all products",
            content: {
                "application/json": {
                    schema: allProductsResponseSchema,
                },
            },
        },
        500: {
            description: "Internal server error",
        },
    },
});
