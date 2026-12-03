
const registerForm = document.getElementById('register-form');
const verificationForm = document.getElementById('verification-form');
const verificationPanel = document.querySelector('[data-verification-panel]');
const resendButton = document.getElementById('resend-code');
const registerMessage = document.getElementById('register-message');

const loginForm = document.getElementById('login-form');
const loginMessage = document.getElementById('login-message');
const loginVerificationPanel = document.querySelector('[data-login-verification-panel]');
const loginVerificationForm = document.getElementById('login-verification-form');

let correoRegistro = sessionStorage.getItem('correoRegistro') || '';
let correoLogin = sessionStorage.getItem('correoLogin') || '';

const mostrarMensaje = (elemento, mensaje, tipo = 'error') => {
    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.className = `auth-message auth-message-${tipo}`;
};

const enviarSolicitud = async (url, datos) => {
    const respuesta = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Ocurrió un error.');
    }

    return resultado;
};

// Limpiar campos al entrar a las páginas
if (loginForm) {
    loginForm.reset();
    if (correoLogin && loginVerificationPanel) {
        loginForm.hidden = true;
        loginVerificationPanel.hidden = false;
        mostrarMensaje(
            loginMessage,
            `Ingresa el código enviado a ${correoLogin}.`,
            'success'
        );
    }

    window.addEventListener('pageshow', () => {
        loginForm.reset();

        const codigo = document.getElementById('login-verification-code');

        if (codigo) {
            codigo.value = '';
        }
    });
}

if (registerForm) {
    registerForm.reset();
    if (correoRegistro && verificationPanel) {
        registerForm.hidden = true;
        verificationPanel.hidden = false;
        mostrarMensaje(
            registerMessage,
            `Ingresa el código enviado a ${correoRegistro}.`,
            'success'
        );
    }
}

// Registro de usuario
if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const nombre = document.getElementById('nombre').value.trim();
        const correo = document.getElementById('correo').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        if (password !== confirmPassword) {
            mostrarMensaje(registerMessage, 'Las contraseñas no coinciden.');
            return;
        }

        const boton = registerForm.querySelector('button[type="submit"]');
        boton.disabled = true;

        try {
            const resultado = await enviarSolicitud('/api/auth/register', {
                nombre,
                correo,
                password
            });

            correoRegistro = resultado.correo;
            sessionStorage.setItem('correoRegistro', correoRegistro);

            registerForm.reset();
            verificationPanel.hidden = false;
            registerForm.hidden = true;

            mostrarMensaje(registerMessage, resultado.mensaje, 'success');
        } catch (error) {
            mostrarMensaje(registerMessage, error.message);
        } finally {
            boton.disabled = false;
        }
    });
}

// Verificación del correo
if (verificationForm) {
    verificationForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const codigoInput = document.getElementById('verification-code');
        const codigo = codigoInput.value.trim();
        const boton = verificationForm.querySelector('button[type="submit"]');

        boton.disabled = true;

        try {
            const resultado = await enviarSolicitud('/api/auth/verify-code', {
                correo: correoRegistro,
                codigo
            });

            codigoInput.value = '';
            mostrarMensaje(registerMessage, resultado.mensaje, 'success');

            sessionStorage.removeItem('correoRegistro');

            verificationForm.hidden = true;

            if (resendButton) {
                resendButton.hidden = true;
            }

            window.location.href = '/products';
        } catch (error) {
            mostrarMensaje(registerMessage, error.message);
        } finally {
            boton.disabled = false;
        }
    });
}

// Reenviar código de registro
if (resendButton) {
    resendButton.addEventListener('click', async () => {
        resendButton.disabled = true;

        try {
            const resultado = await enviarSolicitud('/api/auth/resend-code', {
                correo: correoRegistro
            });

            mostrarMensaje(registerMessage, resultado.mensaje, 'success');
        } catch (error) {
            mostrarMensaje(registerMessage, error.message);
        } finally {
            resendButton.disabled = false;
        }
    });
}

// Inicio de sesión
if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const correoInput = document.getElementById('login-correo');
        const passwordInput = document.getElementById('login-password');

        const correo = correoInput.value.trim();
        const password = passwordInput.value;

        const boton = loginForm.querySelector('button[type="submit"]');
        boton.disabled = true;

        try {
            const resultado = await enviarSolicitud('/api/auth/login', {
                correo,
                password
            });

            correoLogin = resultado.correo;
            sessionStorage.setItem('correoLogin', correoLogin);

            loginForm.reset();

            loginVerificationPanel.hidden = false;
            loginForm.hidden = true;

            mostrarMensaje(loginMessage, resultado.mensaje, 'success');
        } catch (error) {
            mostrarMensaje(loginMessage, error.message);
        } finally {
            boton.disabled = false;
        }
    });
}

// Verificación del inicio de sesión
if (loginVerificationForm) {
    loginVerificationForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const codigoInput = document.getElementById('login-verification-code');
        const codigo = codigoInput.value.trim();

        const boton = loginVerificationForm.querySelector('button[type="submit"]');
        boton.disabled = true;

        try {
            const resultado = await enviarSolicitud('/api/auth/verify-login-code', {
                correo: correoLogin,
                codigo
            });

            codigoInput.value = '';
            sessionStorage.removeItem('correoLogin');

            mostrarMensaje(loginMessage, resultado.mensaje, 'success');

            setTimeout(() => {
                window.location.href = '/';
            }, 1500);
        } catch (error) {
            mostrarMensaje(loginMessage, error.message);
        } finally {
            boton.disabled = false;
        }
    });
}
