import { OpenAPIHono } from "@hono/zod-openapi";
import { getAllProductsRoute } from "./allProducts.route.js";
import { getAllProductsHandler } from "../../../controllers/dashboard/products/getAllProducts.js";
import { getProductByIdRoute } from "./singleProduct.route.js";
import { getProductByIdHandler } from "../../../controllers/dashboard/products/getProductById.js";
import { createProductRoute } from "./newProduct.route.js";
import { createProductHandler } from "../../../controllers/dashboard/products/createProduct.js";

const productsApp = new OpenAPIHono();

// Register all product routes
productsApp.openapi(getAllProductsRoute, getAllProductsHandler);
productsApp.openapi(getProductByIdRoute, getProductByIdHandler);
productsApp.openapi(createProductRoute, createProductHandler);

export default productsApp;
