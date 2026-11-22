const express = require('express');
const { asyncHandler } = require('../../middleware/async-handler');
const { getProduct, listCategories, listProducts } = require('./catalog.service');

function createCatalogRouter({ pool }) {
  const router = express.Router();

  router.get('/categories', asyncHandler(async (request, response) => {
    const categories = await listCategories(pool);
    response.status(200).json({ data: { categories } });
  }));

  router.get('/products', asyncHandler(async (request, response) => {
    const result = await listProducts(pool, request.query);
    response.status(200).json({ data: result });
  }));

  router.get('/products/:productId', asyncHandler(async (request, response) => {
    const product = await getProduct(pool, request.params.productId);
    response.status(200).json({ data: { product } });
  }));

  return router;
}

module.exports = { createCatalogRouter };
