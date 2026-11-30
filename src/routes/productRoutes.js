
const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');

// Consultar todos los productos
router.get('/', productController.getProducts);

// Consultar un producto por su ID
router.get('/:id', productController.getProduct);

// Registrar un producto
router.post('/', productController.createProduct);

// Actualizar un producto
router.put('/:id', productController.updateProduct);

// Eliminar un producto
router.delete('/:id', productController.deleteProduct);

module.exports = router;
