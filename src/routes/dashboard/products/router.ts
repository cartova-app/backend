import { OpenAPIHono } from '@hono/zod-openapi';
import { HTTPException } from 'hono/http-exception';
import { requiresStoreAccess } from '../../../middlewares/auth.js';
import {
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  updateProduct,
} from '../../../services/products.js';
import {
  createProductRoute,
  deleteProductRoute,
  getAllProductsRoute,
  getProductByIdRoute,
  updateProductRoute,
} from './config.js';

const router = new OpenAPIHono();

router.use(requiresStoreAccess);

// TODO: implement response schema for pagination
router.openapi(getAllProductsRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const products = await getAllProducts(storeId, c.req.valid('query'));
  return c.jsonWithMeta<typeof getAllProductsRoute>(products);
});

router.openapi(getProductByIdRoute, async (c) => {
  const { storeId, id } = c.req.valid('param');

  const product = await getProductById(storeId, id);
  if (!product) {
    throw new HTTPException(404, { message: 'Product not found' });
  }

  return c.jsonWithMeta<typeof getProductByIdRoute>(product);
});

router.openapi(createProductRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const body = c.req.valid('json');
  const newProduct = await createProduct(body, c.user!.id, storeId);
  return c.jsonWithMeta<typeof createProductRoute>(newProduct, 201);
});

router.openapi(updateProductRoute, async (c) => {
  const { storeId, id } = c.req.valid('param');
  const body = c.req.valid('json');
  const updatedProduct = await updateProduct(storeId, id, body);
  return c.jsonWithMeta<typeof updateProductRoute>(updatedProduct, 201);
});

router.openapi(deleteProductRoute, async (c) => {
  const { storeId, id } = c.req.valid('param');
  const deletedProduct = await deleteProduct(storeId, id);
  return c.jsonWithMeta<typeof deleteProductRoute>(deletedProduct);
});

export default router;
