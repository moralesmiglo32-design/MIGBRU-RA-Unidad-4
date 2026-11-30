document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-auth-form]').forEach((form) => {
        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const mensaje = form.querySelector('[data-auth-message]');
            const boton = form.querySelector('button[type="submit"]');
            const datos = Object.fromEntries(new FormData(form));

            if (datos.password && datos.password.length < 8) {
                mostrarMensaje(mensaje, 'La contraseña debe tener al menos 8 caracteres.', true);
                return;
            }

            if (datos.confirmar_password && datos.password !== datos.confirmar_password) {
                mostrarMensaje(mensaje, 'Las contraseñas no coinciden.', true);
                return;
            }

            if (datos.codigo && !/^\d{6}$/.test(datos.codigo)) {
                mostrarMensaje(mensaje, 'El código debe tener 6 dígitos.', true);
                return;
            }

            const textoBoton = boton.textContent;
            boton.disabled = true;
            boton.textContent = 'Procesando...';

            try {
                const respuesta = await fetch(form.action, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
                const resultado = await respuesta.json();

                if (!respuesta.ok) {
                    mostrarMensaje(mensaje, resultado.mensaje || 'Ocurrió un error.', true);
                    return;
                }

                mostrarMensaje(mensaje, resultado.mensaje, false);

                if (resultado.requiereVerificacion) {
                    const panelRegistro = document.querySelector('[data-register-verification-panel]');
                    const correoRegistro = document.querySelector('[data-register-verification-email]');

                    if (panelRegistro && correoRegistro) {
                        panelRegistro.hidden = false;
                        correoRegistro.value = resultado.correo;
                        form.hidden = true;
                    } else if (document.querySelector('[data-verification-panel]')) {
                        document.querySelector('[data-verification-panel]').hidden = false;
                        document.querySelector('[data-verification-email]').value = resultado.correo;
                        form.hidden = true;
                    }
                }

                if (resultado.requiereCodigoLogin) {
                    form.hidden = true;
                    document.querySelector('[data-login-verification-panel]').hidden = false;
                    document.querySelector('[data-login-email]').value = resultado.correo;
                }

                if (!resultado.requiereVerificacion && !resultado.requiereCodigoLogin &&
                    (form.action.endsWith('/verify-code') || form.action.endsWith('/verify-login-code'))) {
                    setTimeout(() => {
                        window.location.href = form.action.endsWith('/verify-login-code') ? '/' : '/login';
                    }, 700);
                }
            } catch (error) {
                mostrarMensaje(mensaje, 'No fue posible conectar con el servidor.', true);
            } finally {
                boton.disabled = false;
                boton.textContent = textoBoton;
            }
        });
    });

    document.querySelectorAll('[data-resend-code], [data-resend-register-code]').forEach((botonReenvio) => {
        botonReenvio.addEventListener('click', async () => {
            const esRegistro = botonReenvio.hasAttribute('data-resend-register-code');
            const selectorCorreo = esRegistro
                ? '[data-register-verification-email]'
                : '[data-verification-email]';
            const selectorPanel = esRegistro
                ? '[data-register-verification-panel]'
                : '[data-verification-panel]';

            const correo = document.querySelector(selectorCorreo)?.value;
            if (!correo) return;

            botonReenvio.disabled = true;
            try {
                const respuesta = await fetch('/api/auth/resend-code', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ correo })
                });
                const resultado = await respuesta.json();
                const mensaje = document.querySelector(`${selectorPanel} [data-auth-message]`);
                mostrarMensaje(mensaje, resultado.mensaje, !respuesta.ok);
            } catch (error) {
                const mensaje = document.querySelector(`${selectorPanel} [data-auth-message]`);
                mostrarMensaje(mensaje, 'No fue posible reenviar el código.', true);
            } finally {
                botonReenvio.disabled = false;
            }
        });
    });
});

function mostrarMensaje(elemento, texto, esError) {
    if (!elemento) return;
    elemento.textContent = texto;
    elemento.className = `auth-message ${esError ? 'auth-message-error' : 'auth-message-success'}`;
}
