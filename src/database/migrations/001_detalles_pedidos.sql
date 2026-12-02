
-- Agregar identificadores de Square a los pedidos
ALTER TABLE pedidos
    ADD COLUMN square_order_id VARCHAR(100) NULL,
    ADD COLUMN payment_link_id VARCHAR(100) NULL,
    ADD COLUMN payment_id VARCHAR(100) NULL;

-- Guardar los productos que pertenecen a cada pedido
CREATE TABLE detalle_pedidos (
    id INT NOT NULL AUTO_INCREMENT,
    pedido_id INT NOT NULL,
    producto_id INT NOT NULL,
    nombre_producto VARCHAR(150) NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    cantidad INT NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_detalle_pedido (pedido_id),
    KEY idx_detalle_producto (producto_id),
    CONSTRAINT fk_detalle_pedido
        FOREIGN KEY (pedido_id)
        REFERENCES pedidos(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto
        FOREIGN KEY (producto_id)
        REFERENCES productos(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
