# MIGBRU

Aplicacion web hibrida de comercio electronico.

Proyecto academico - Resultado de Aprendizaje Unidad 4.

## Equipo
- Miguel
- Bruno

## Tecnologias
- HTML5
- CSS3
- JavaScript
- Node.js
- Express
- MySQL
- OpenWeather API
- OpenStreetMap
- Square Sandbox

## Carrito y pagos
- Para una base nueva, ejecuta `database/schema.sql` y después, en este orden, `src/database/migrations/001_detalles_pedidos.sql`, `src/database/migrations/002_carrito_por_usuario.sql` y `src/database/migrations/003_marca_productos.sql`.
- Para una base existente que ya tenga la migración `001_detalles_pedidos.sql`, ejecuta `002_carrito_por_usuario.sql` y luego `003_marca_productos.sql`.
- El carrito se guarda en la base de datos por usuario.
- Configura `APP_URL` con la URL pública de la aplicación (por ejemplo, `http://localhost:3000`) para que Square regrese a la tienda al terminar el pago.
- Al confirmar el webhook de Square, el pedido se marca como pagado y se descuenta del carrito la cantidad comprada.
- Copia `.env.example` a `.env` y agrega tus propias credenciales. No compartas ni subas `.env`.
