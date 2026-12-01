const db = require('../config/database');

const buscarProductos = async (req, res) => {
    try {
        const q = req.query.q?.trim();
        const categoria = req.query.categoria?.trim();
        const precioMin = req.query.precio_min?.trim();
        const precioMax = req.query.precio_max?.trim();

        const condiciones = [];
        const parametros = [];

        if (q) {
            const coincidencia = `%${q}%`;
            condiciones.push('(nombre LIKE ? OR descripcion LIKE ?)');
            parametros.push(coincidencia, coincidencia);
        }

        if (categoria) {
            const coincidencia = `%${categoria}%`;
            condiciones.push('(nombre LIKE ? OR descripcion LIKE ?)');
            parametros.push(coincidencia, coincidencia);
        }

        if (precioMin !== undefined && precioMin !== '') {
            const valor = Number(precioMin);
            if (!Number.isFinite(valor) || valor < 0) {
                return res.status(400).json({ mensaje: 'El precio mínimo no es válido.' });
            }
            condiciones.push('precio >= ?');
            parametros.push(valor);
        }

        if (precioMax !== undefined && precioMax !== '') {
            const valor = Number(precioMax);
            if (!Number.isFinite(valor) || valor < 0) {
                return res.status(400).json({ mensaje: 'El precio máximo no es válido.' });
            }
            condiciones.push('precio <= ?');
            parametros.push(valor);
        }

        if (precioMin !== undefined && precioMax !== undefined &&
            precioMin !== '' && precioMax !== '' && Number(precioMin) > Number(precioMax)) {
            return res.status(400).json({ mensaje: 'El precio mínimo no puede superar al máximo.' });
        }

        let sql = 'SELECT id, nombre, descripcion, precio, imagen, stock FROM productos';
        if (condiciones.length > 0) {
            sql += ` WHERE ${condiciones.join(' AND ')}`;
        }
        sql += ' ORDER BY nombre ASC';

        const [productos] = await db.query(sql, parametros);

        return res.json({
            total: productos.length,
            productos,
            mensaje: productos.length === 0 ? 'No se encontraron productos.' : undefined
        });
    } catch (error) {
        console.error('Error al buscar productos:', error);
        return res.status(500).json({ mensaje: 'No fue posible realizar la búsqueda.' });
    }
};

module.exports = { buscarProductos };
