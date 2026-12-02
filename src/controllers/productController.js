
const productQueries = require('../database/productQueries');

// Obtener todos los productos
const getProducts = async (req, res) => {
    try {
        const products = await productQueries.getAllProducts();
        res.json(products);
    } catch (error) {
        console.error('Error al consultar productos:', error);
        res.status(500).json({
            message: 'Error al obtener los productos'
        });
    }
};

// Obtener un producto por ID
const getProduct = async (req, res) => {
    try {
        const product = await productQueries.getProductById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        res.json(product);
    } catch (error) {
        console.error('Error al consultar producto:', error);
        res.status(500).json({
            message: 'Error al obtener el producto'
        });
    }
};

// Registrar un producto
const createProduct = async (req, res) => {
    try {
        const { marca, nombre, descripcion, precio, imagen, stock } = req.body;

        if (!nombre || precio === undefined || Number(precio) <= 0) {
            return res.status(400).json({
                message: 'El nombre y un precio válido son obligatorios'
            });
        }

        const productId = await productQueries.createProduct({
            marca,
            nombre,
            descripcion,
            precio,
            imagen,
            stock: stock ?? 0
        });

        res.status(201).json({
            message: 'Producto registrado correctamente',
            id: productId
        });
    } catch (error) {
        console.error('Error al registrar producto:', error);
        res.status(500).json({
            message: 'Error al registrar el producto'
        });
    }
};

// Actualizar un producto
const updateProduct = async (req, res) => {
    try {
        const { marca, nombre, descripcion, precio, imagen, stock } = req.body;

        const affectedRows = await productQueries.updateProduct(req.params.id, {
            marca,
            nombre,
            descripcion,
            precio,
            imagen,
            stock
        });

        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        res.json({
            message: 'Producto actualizado correctamente'
        });
    } catch (error) {
        console.error('Error al actualizar producto:', error);
        res.status(500).json({
            message: 'Error al actualizar el producto'
        });
    }
};

// Eliminar un producto
const deleteProduct = async (req, res) => {
    try {
        const affectedRows = await productQueries.deleteProduct(req.params.id);

        if (affectedRows === 0) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        res.json({
            message: 'Producto eliminado correctamente'
        });
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        res.status(500).json({
            message: 'Error al eliminar el producto'
        });
    }
};

module.exports = {
    getProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct
};
