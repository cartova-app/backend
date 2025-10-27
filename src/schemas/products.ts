import { z } from "@hono/zod-openapi";

export const ProductSchema = z
    .object({
        id: z.uuid().openapi({
            example: "1b4db7eb-4057-5ddf-91e0-36dec72071f5",
            description: "Unique product identifier",
        }),
        title: z.string().min(2).openapi({
            example: "iPhone 16 Pro",
            description: "Product title",
        }),
        description: z.string().min(2).openapi({
            example: "Latest phone from Apple",
            description: "Detailed product description",
        }),
        price: z.number().positive().openapi({
            example: 15000,
            description: "Price in EGP",
        }),
        quantity: z.number().int().nonnegative().openapi({
            example: 15,
            description: "Available stock quantity",
        }),
        images: z.string().optional().openapi({
            example: "images/iphone-16-pro",
            description: "Path to product images",
        }),
        store_id: z.uuid().openapi({
            example: "1b4db7eb-4057-5ddf-91e0-36dec72071f5",
            description: "Store that owns the product",
        }),
        creator_id: z.uuid().openapi({
            example: "1b4db7eb-4057-5ddf-91e0-36dec72071f5",
            description: "Creator of the product",
        }),
    })
    .openapi("Product");

export const CreateProductSchema = ProductSchema.omit({
    id: true,
    store_id: true,
    creator_id: true,
}).openapi("CreateProduct");

export const ProductIdSchema = z
    .object({
        id: z.uuid().openapi({
            example: "1b4db7eb-4057-5ddf-91e0-36dec72071f5",
            description: "Product UUID",
        }),
    })
    .openapi("ProductId");

export const ProductsArraySchema = z
    .array(ProductSchema)
    .openapi("ProductsArray");

export type Product = z.infer<typeof ProductSchema>;
export type CreateProduct = z.infer<typeof CreateProductSchema>;
export type ProductId = z.infer<typeof ProductIdSchema>;
export type ProductsArray = z.infer<typeof ProductsArraySchema>;
