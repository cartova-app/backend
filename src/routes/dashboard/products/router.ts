import { OpenAPIHono } from "@hono/zod-openapi";
import {
    getAllProducts,
    getProductById,
    createProduct,
} from "../../../services/products.js";
import { createProductRoute, getAllProductsRoute, getProductByIdRoute } from "./config.js";

const app = new OpenAPIHono().basePath("/api/dashboard/products");

app.openapi(getAllProductsRoute, async (c) => {
    const products = getAllProducts();
    return c.json(products);
});

app.openapi(getProductByIdRoute, async (c) => {
    const { id } = c.req.valid("param");

    const product = getProductById(id);
    if (!product) {
        return c.json({ error: "Product not found" }, 404);
    }

    return c.json(product);
});

app.openapi(createProductRoute, async (c) => {
    const body = c.req.valid("json");
    const newProduct = createProduct(body);
    return c.json(newProduct, 201);
});

export default app;
