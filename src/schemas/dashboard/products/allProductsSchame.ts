import { z } from "@hono/zod-openapi";
import { singleProductResponseSchema } from "./singleProductSchema.js";

export const allProductsResponseSchema = z
    .array(singleProductResponseSchema)
    .openapi({
        description: "List of all available products.",
        example: [
            {
                id: "21d68c3f-d9c9-48e2-8c7e-ce70105a5455",
                title: "Dell G15 5510",
                description: "A very cool laptop",
                price: 15000,
                quantity: 15,
                images: "images/dell-g15-5510",
                store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
                creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
            },
        ],
    });
