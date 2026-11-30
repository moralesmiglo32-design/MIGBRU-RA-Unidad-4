const express = require('express');
const { buscarProductos } = require('../controllers/searchController');

const router = express.Router();

router.get('/', buscarProductos);

module.exports = router;
