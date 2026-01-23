import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { validator } from 'hono-openapi';
import { validateImage } from '../../../lib/filemanager.js';
import { requiresStoreAccess } from '../../../middlewares/auth.js';
import {
  ProductCreateSchema,
  ProductIdParamsSchema,
  ProductQuerySchema,
  ProductStoreIdSchema,
  ProductUpdateSchema,
} from '../../../schemas/products.js';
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
router.get('/', getAllProductsRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const products = await getAllProducts(storeId, c.req.valid('query'));
  return c.json(products);
});

router.get('/:id', getProductByIdRoute, validator('param', ProductIdParamsSchema), async (c) => {
  const { storeId, id } = c.req.valid('param');

  const product = await getProductById(storeId, id);
  if (!product) {
    throw new HTTPException(404, { message: 'Product not found' });
  }

  return c.json(product);
});

router.post(
  '/',
  createProductRoute,
  validator('param', ProductStoreIdSchema),
  validator('form', ProductCreateSchema),
  async (c) => {
    const { storeId } = c.req.valid('param');
    const body = c.req.valid('form');

    if (body.addedImages && !Array.isArray(body.addedImages)) {
      body.addedImages = [body.addedImages];
    }

    if (Array.isArray(body.addedImages)) {
      await Promise.all(body.addedImages.map(async (image) => await validateImage(image)));
    }

    const newProduct = await createProduct(body, c.user!.id, storeId);
    return c.json(newProduct, 201);
  },
);

router.put(
  '/:id',
  updateProductRoute,
  validator('param', ProductIdParamsSchema),
  validator('form', ProductUpdateSchema),
  async (c) => {
    const { storeId, id } = c.req.valid('param');
    const body = c.req.valid('form');

    if (body.addedImages && !Array.isArray(body.addedImages)) {
      body.addedImages = [body.addedImages];
    }

    if (Array.isArray(body.addedImages)) {
      await Promise.all(body.addedImages.map(async (image) => await validateImage(image)));
    }

    const updatedProduct = await updateProduct(storeId, id, body);
    return c.json(updatedProduct, 201);
  },
);

router.delete('/:id', deleteProductRoute, validator('param', ProductIdParamsSchema), async (c) => {
  const { storeId, id } = c.req.valid('param');
  const deletedProduct = await deleteProduct(storeId, id);
  return c.json(deletedProduct);
});

export default router;
