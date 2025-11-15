import type { CreateProduct, Product } from '../schemas/products.js';

const products: Product[] = [
  {
    id: '21d68c3f-d9c9-48e2-8c7e-ce70105a5455',
    name: 'Dell G15 5510',
    description: 'A very cool laptop',
    price: 15000,
    quantity: 20,
    images: ['images/dell-g15-5510'],
    storeId: 'a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4',
    creatorId: 'be9ace56-02d4-4906-8973-ab7069982705',
    categories: ['electronics', 'computers'],
    createdAt: new Date('2023-10-01T10:00:00Z'),
    updatedAt: new Date('2023-10-05T12:00:00Z'),
    creator: undefined,
    store: undefined,
  },
  {
    id: '682df294-808a-4278-bdd2-b3713555a38d',
    name: 'iPhone 16 pro',
    description: 'A very bad and expensive phone',
    price: 76000,
    quantity: 6,
    images: ['images/iphone-16-pro'],
    storeId: 'a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4',
    creatorId: 'be9ace56-02d4-4906-8973-ab7069982705',
    categories: ['electronics', 'phones'],
    createdAt: new Date('2023-11-15T09:30:00Z'),
    updatedAt: new Date('2023-11-20T11:45:00Z'),
    creator: undefined,
    store: undefined,
  },
  {
    id: 'df0ad0e7-c93b-4423-abfb-a6e9987375d3',
    name: 'Samsung Galaxy A24',
    description: 'A good and cheap phone',
    price: 12000,
    quantity: 30,
    images: ['images/samsung-galaxy-a24'],
    storeId: 'a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4',
    creatorId: 'be9ace56-02d4-4906-8973-ab7069982705',
    categories: ['electronics', 'phones'],
    createdAt: new Date('2023-09-10T14:20:00Z'),
    updatedAt: new Date('2023-09-15T16:35:00Z'),
    creator: undefined,
    store: undefined,
  },
];

/**
 * Get all products from the store
 * @returns Array of all products
 */
export const getAllProducts = (): Product[] => {
  return products;
};

/**
 * Get a single product by ID
 * @param id - Product UUID
 * @returns Product if found, undefined if not found
 */
export const getProductById = (id: string): Product | undefined => {
  return products.find((product) => product.id === id);
};

/**
 * Create a new product
 * @param productData - Product data without auto-generated fields
 * @returns The created product with auto-generated fields
 */
export const createProduct = (productData: CreateProduct): Product => {
  const newProduct: Product = {
    id: crypto.randomUUID(),
    ...productData,
    images: productData.images || ['images/default-product'],
    storeId: 'a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4', // Mock store ID
    creatorId: 'be9ace56-02d4-4906-8973-ab7069982705', // Mock creator ID
    createdAt: new Date(),
    updatedAt: new Date(),
    creator: undefined,
    store: undefined,
  };

  products.push(newProduct);
  return newProduct;
};

/**
 * Update an existing product
 * @param id - Product UUID
 * @param updateData - Partial product data to update
 * @returns Updated product if found, undefined if not found
 */
export const updateProduct = (id: string, updateData: Partial<CreateProduct>): Product | undefined => {
  const productIndex = products.findIndex((product) => product.id === id);
  if (productIndex === -1) return undefined;

  products[productIndex] = {
    ...products[productIndex],
    ...updateData,
  } as Product;

  return products[productIndex];
};

/**
 * Delete a product by ID
 * @param id - Product UUID
 * @returns true if deleted, false if not found
 */
export const deleteProduct = (id: string): boolean => {
  const productIndex = products.findIndex((product) => product.id === id);
  if (productIndex === -1) return false;

  products.splice(productIndex, 1);
  return true;
};

/**
 * Get products count
 * @returns Total number of products
 */
export const getProductsCount = (): number => {
  return products.length;
};
