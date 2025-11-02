import { OpenAPIHono } from '@hono/zod-openapi';
import { HTTPException } from 'hono/http-exception';
import {
  getAllProducts,
  getProductById,
  createProduct,
} from '../../../services/products.js';
import { successResponse } from '../../../utils/response.js';
import {
  createProductRoute,
  getAllProductsRoute,
  getProductByIdRoute,
} from './config.js';

const app = new OpenAPIHono().basePath('/api/dashboard/products');

app.openapi(getAllProductsRoute, async (c) => {
  const products = getAllProducts();
  return successResponse(c, products) as any;
});

app.openapi(getProductByIdRoute, async (c) => {
  const { id } = c.req.valid('param');

  const product = getProductById(id);
  if (!product) {
    throw new HTTPException(404, { message: 'Product not found' });
  }

  return successResponse(c, product) as any;
});

app.openapi(createProductRoute, async (c) => {
  const body = c.req.valid('json');
  const newProduct = createProduct(body);
  return successResponse(c, newProduct, 201) as any;
});

export default app;
