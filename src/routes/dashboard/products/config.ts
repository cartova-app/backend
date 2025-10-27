import { createRoute } from "@hono/zod-openapi";
import { CreateProductSchema, ProductIdSchema, ProductsArraySchema, ProductSchema } from "../../../schemas/products.js";

export const getAllProductsRoute = createRoute({
    method: "get",
    path: "/",
    tags: ["Products"],
    summary: "Get all products",
    description:
        "Retrieve the complete list of products available in the dashboard.",
    responses: {
        200: {
            description: "List of all products",
            content: {
                "application/json": {
                    schema: ProductsArraySchema,
                },
            },
        },
        500: {
            description: "Internal server error",
        },
    },
});

export const getProductByIdRoute = createRoute({
    method: "get",
    path: "/{id}",
    tags: ["Products"],
    summary: "Get product by ID",
    description: "Retrieve details of a specific product using its UUID.",
    request: {
        params: ProductIdSchema,
    },
    responses: {
        200: {
            description: "Single product details",
            content: {
                "application/json": {
                    schema: ProductSchema,
                },
            },
        },
        404: {
            description: "Product not found",
            content: {
                "application/json": {
                    schema: {
                        type: "object",
                        properties: {
                            error: {
                                type: "string",
                                example: "Product not found",
                            },
                        },
                    },
                },
            },
        },
        500: { description: "Internal server error" },
    },
});

export const createProductRoute = createRoute({
    method: "post",
    path: "/",
    tags: ["Products"],
    summary: "Create new product",
    description: "Add a new product to the dashboard with required details.",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: CreateProductSchema,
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
                    schema: ProductSchema,
                },
            },
        },
        400: {
            description: "Invalid product data",
            content: {
                "application/json": {
                    schema: {
                        type: "object",
                        properties: {
                            error: {
                                type: "string",
                                example: "Invalid product data",
                            },
                        },
                    },
                },
            },
        },
    },
});