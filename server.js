const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const db = require('./src/config/database');
const productRoutes = require('./src/routes/productRoutes');
const weatherRoutes = require('./src/routes/weatherRoutes');
const authRoutes = require('./src/routes/authRoutes');
const searchRoutes = require('./src/routes/searchRoutes');
const paymentRoutes = require('./src/routes/paymentRoutes');
const cartRoutes = require('./src/routes/cartRoutes');
const { recibirWebhook } = require('./src/controllers/paymentWebhookController');

const app = express();
const PORT = process.env.PORT || 3000;


    // Webhook de Square: recibe el cuerpo original
console.log('MIGBRU: registrando ruta del webhook');

app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    recibirWebhook
);
// Configuracion general
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    name: 'migbru_session',
    secret: process.env.SESSION_SECRET || 'migbru-desarrollo-local',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24
    }
}));

// Rutas de productos
app.use('/api/products', productRoutes);

// Rutas del clima
app.use('/api/weather', weatherRoutes);

// Rutas de autenticacion
app.use('/api/auth', authRoutes);

// Rutas de búsqueda
app.use('/api/search', searchRoutes);

// Rutas de pagos
app.use('/api/payments', paymentRoutes);
app.use('/api/cart', cartRoutes);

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

// Inicio de sesion
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

// Registro
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'register.html'));
});

// Búsqueda de ubicaciones
app.get('/search', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'search.html'));
});

// La información de la empresa forma parte de la página de inicio
app.get('/about', (req, res) => {
    res.redirect('/');
});

// Mantener compatibles los enlaces antiguos de ubicaciones
app.get('/map', (req, res) => {
    res.redirect('/search');
});

// Iniciar servidor
async function iniciarServidor() {
    try {
        const conexion = await db.getConnection();
        console.log('MIGBRU conectado correctamente a MySQL');
        conexion.release();
    } catch (error) {
        console.error('Error al conectar con MySQL:', error.message || 'Configuración o servicio no disponible');
    }

    app.listen(PORT, () => {
        console.log(`MIGBRU disponible en http://localhost:${PORT}`);
    });
}

iniciarServidor();
