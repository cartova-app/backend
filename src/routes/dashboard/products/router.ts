import { HttpNotFound } from '@httpx/exception';
import { Hono } from 'hono';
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

const router = new Hono();

router.use(requiresStoreAccess);

// TODO: implement response schema for pagination
router.get('/', ...getAllProductsRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const products = await getAllProducts(storeId, c.req.valid('query'));
  return c.json(products);
});

router.get('/:productId', ...getProductByIdRoute, async (c) => {
  const { storeId, productId } = c.req.valid('param');

  const product = await getProductById(storeId, productId);
  if (!product) {
    throw new HttpNotFound('Product not found');
  }

  return c.json(product);
});

router.post('/', ...createProductRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const body = c.req.valid('json');

  const newProduct = await createProduct(body, c.user!.id, storeId);
  return c.json(newProduct, 201);
});

router.put('/:productId', ...updateProductRoute, async (c) => {
  const { storeId, productId } = c.req.valid('param');
  const body = c.req.valid('json');

  const updatedProduct = await updateProduct(storeId, productId, body);
  return c.json(updatedProduct);
});

router.delete('/:productId', ...deleteProductRoute, async (c) => {
  const { storeId, productId } = c.req.valid('param');
  const deletedProduct = await deleteProduct(storeId, productId);
  return c.json(deletedProduct);
});

export default router;
