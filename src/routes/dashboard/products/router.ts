import { HttpNotFound, HttpUnprocessableEntity } from '@httpx/exception';
import { Hono } from 'hono';
import { validateImage } from '../../../lib/file-type.js';
import { requiresStoreAccess } from '../../../middlewares/auth.js';
import {
  addImageToProduct,
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  removeImageFromProduct,
  updateProduct,
} from '../../../services/products.js';
import { saveImageToStorage } from '../../../services/storage.js';
import {
  addProductImageRoute,
  createProductRoute,
  deleteProductRoute,
  getAllProductsRoute,
  getProductByIdRoute,
  removeProductImageRoute,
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

router.post('/:productId/images', ...addProductImageRoute, async (c) => {
  const { storeId, productId } = c.req.valid('param');
  const { file } = c.req.valid('form');

  if (!validateImage(file)) {
    throw new HttpUnprocessableEntity({ message: 'Invalid image file' });
  }

  const fileName = await saveImageToStorage(file);

  const updatedProduct = await addImageToProduct(storeId, productId, fileName);
  return c.json(updatedProduct);
});

router.delete('/:productId/images', ...removeProductImageRoute, async (c) => {
  const { storeId, productId } = c.req.valid('param');

  const { url } = c.req.valid('json');

  const updatedProduct = await removeImageFromProduct(storeId, productId, url);

  return c.json(updatedProduct);
});

router.delete('/:productId', ...deleteProductRoute, async (c) => {
  const { storeId, productId } = c.req.valid('param');
  const deletedProduct = await deleteProduct(storeId, productId);
  return c.json(deletedProduct);
});

export default router;
