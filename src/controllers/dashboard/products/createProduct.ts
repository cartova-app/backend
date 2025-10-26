import type { Context } from "hono";
import { zValidator } from "@hono/zod-validator";
import { createProductRequestSchema } from "../../../schemas/dashboard/products/newProductSchema.js";
import { z } from "zod";

export const createProductHandler = async (c: Context) => {
    const validate = zValidator("json", createProductRequestSchema);
    const result = await validate(c, async () => { });
    if (result) return result;

    const body = c.req.validatedBody as z.infer<typeof createProductRequestSchema>;

    // Simulate DB writing
    const created = {
        id: "generated-uuid-v4-here",
        ...body,
        store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
        creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
    };

    return c.json(created, 201);
};
