
const db = require('../config/database');

// Consultar todos los productos
const getAllProducts = async () => {
    const [rows] = await db.query(
        'SELECT * FROM productos'
    );
    return rows;
};

// Buscar un producto por su ID
const getProductById = async (id) => {
    const [rows] = await db.query(
        'SELECT * FROM productos WHERE id = ?',
        [id]
    );
    return rows[0];
};

// Agregar un producto
const createProduct = async (product) => {
    const { marca, nombre, descripcion, precio, imagen, stock } = product;

    const [result] = await db.query(
        `INSERT INTO productos (marca, nombre, descripcion, precio, imagen, stock)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [marca, nombre, descripcion, precio, imagen, stock]
    );

    return result.insertId;
};

// Actualizar un producto
const updateProduct = async (id, product) => {
    const { marca, nombre, descripcion, precio, imagen, stock } = product;

    const [result] = await db.query(
        `UPDATE productos
         SET marca = ?, nombre = ?, descripcion = ?, precio = ?, imagen = ?, stock = ?
         WHERE id = ?`,
        [marca, nombre, descripcion, precio, imagen, stock, id]
    );

    return result.affectedRows;
};

// Eliminar un producto
const deleteProduct = async (id) => {
    const [result] = await db.query(
        'DELETE FROM productos WHERE id = ?',
        [id]
    );

    return result.affectedRows;
};

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
