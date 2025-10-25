import { z } from "@hono/zod-openapi";

export const createProductRequestSchema = z
    .object({
        title: z.string().min(2).openapi({ example: "iPhone 16 Pro" }),
        description: z
            .string()
            .min(2)
            .openapi({ example: "Latest phone from Apple" }),
        price: z
            .number()
            .positive()
            .openapi({ example: 15000, description: "Product price in EGP" }),
        quantity: z
            .number()
            .int()
            .nonnegative()
            .openapi({ example: 15, description: "Quantity in stock" }),
        images: z
            .string()
            .optional()
            .openapi({
                example: "images/iphone-16-pro",
                description: "Path to image folder",
            }),
    })
    .openapi({
        description: "Schema for creating a new product.",
    });
