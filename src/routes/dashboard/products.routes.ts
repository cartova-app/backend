import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import {
    ProductSchema,
    CreateProductSchema,
    ProductIdSchema,
    ProductsArraySchema,
} from "../../schemas/dashboard/products.schemas.js";
import {
    getAllProducts,
    getProductById,
    createProduct,
} from "../../services/dashboard/products.service.js";
import { successResponse } from "../../utils/response.util.js";
import { HTTPException } from "hono/http-exception";
import {
    createApiResponseSchema,
    ErrorResponseSchema,
} from "../../schemas/api-response.schemas.js";

const app = new OpenAPIHono();

const getAllProductsRoute = createRoute({
    method: "get",
    path: "/dashboard/products",
    tags: ["Products"],
    summary: "Get all products",
    description:
        "Retrieve the complete list of products available in the dashboard.",
    responses: {
        200: {
            description: "List of all products",
            content: {
                "application/json": {
                    schema: createApiResponseSchema(ProductsArraySchema),
                },
            },
        },
        500: {
            description: "Internal server error",
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
        },
    },
});

const getProductByIdRoute = createRoute({
    method: "get",
    path: "/dashboard/products/{id}",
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
                    schema: createApiResponseSchema(ProductSchema),
                },
            },
        },
        404: {
            description: "Product not found",
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
        },
        500: {
            description: "Internal server error",
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
        },
    },
});

const createProductRoute = createRoute({
    method: "post",
    path: "/dashboard/products",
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
                    schema: createApiResponseSchema(ProductSchema),
                },
            },
        },
        400: {
            description: "Invalid product data",
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
        },
        500: {
            description: "Internal server error",
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
        },
    },
});

app.openapi(getAllProductsRoute, async (c) => {
    const products = getAllProducts();
    return successResponse(c, products) as any;
});

app.openapi(getProductByIdRoute, async (c) => {
    const { id } = c.req.valid("param");

    const product = getProductById(id);
    if (!product) {
        throw new HTTPException(404, { message: "Product not found" });
    }

    return successResponse(c, product) as any;
});

app.openapi(createProductRoute, async (c) => {
    const body = c.req.valid("json");
    const newProduct = createProduct(body);
    return successResponse(c, newProduct, 201) as any;
});

export default app;
