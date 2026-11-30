
const express = require('express');
const path = require('path');
require('dotenv').config();

const db = require('./src/config/database');
const productRoutes = require('./src/routes/productRoutes');
const weatherRoutes = require('./src/routes/weatherRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuracion general
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas de productos
app.use('/api/products', productRoutes);

// Rutas del clima
app.use('/api/weather', weatherRoutes);

// Archivos CSS, JavaScript e imagenes
app.use(express.static(path.join(__dirname, 'public')));

// Pagina de inicio
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// Catalogo de productos
app.get('/products', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'products.html'));
});

// Informacion de la empresa
app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'about.html'));
});

// Iniciar servidor
async function iniciarServidor() {
    try {
        const conexion = await db.getConnection();
        console.log('MIGBRU conectado correctamente a MySQL');
        conexion.release();

        app.listen(PORT, () => {
            console.log(`MIGBRU disponible en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Error al conectar con MySQL:', error.message);
    }
}

iniciarServidor();
