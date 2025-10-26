import type { Context } from "hono";
import { getAllProducts } from "../../../services/dashboard/products.service.js";

export const getAllProductsHandler = async (c: Context) => {
    const sample = getAllProducts();
    return c.json(sample);
};
