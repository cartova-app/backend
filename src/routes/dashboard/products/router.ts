import { OpenAPIHono } from '@hono/zod-openapi';
import { HTTPException } from 'hono/http-exception';
import {
  createProduct,
  getAllProducts,
  getProductById,
} from '../../../services/products.js';
import {
  createProductRoute,
  getAllProductsRoute,
  getProductByIdRoute,
} from './config.js';

const app = new OpenAPIHono().basePath('/api/dashboard/products');

app.openapi(getAllProductsRoute, async (c) => {
  const products = getAllProducts();
  return c.jsonWithMeta<typeof getAllProductsRoute>(products);
});

app.openapi(getProductByIdRoute, async (c) => {
  const { id } = c.req.valid('param');

  const product = getProductById(id);
  if (!product) {
    throw new HTTPException(404, { message: 'Product not found' });
  }

  return c.jsonWithMeta<typeof getProductByIdRoute>(product);
});

app.openapi(createProductRoute, async (c) => {
  const body = c.req.valid('json');
  const newProduct = createProduct(body);
  return c.jsonWithMeta<typeof createProductRoute>(newProduct, 201);
});

export default app;
