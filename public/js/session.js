document.addEventListener('DOMContentLoaded', async () => {
    const item = document.querySelector('[data-auth-nav-item]');
    if (!item) return;

    try {
        const respuesta = await fetch('/api/auth/session', {
            credentials: 'same-origin'
        });

        if (!respuesta.ok) {
            item.hidden = false;
            return;
        }

        const resultado = await respuesta.json();
        if (!resultado.autenticado || !resultado.usuario) {
            item.hidden = false;
            return;
        }

        const enlace = document.createElement('a');
        enlace.href = '#';
        enlace.textContent = `Hola, ${resultado.usuario.nombre}`;
        enlace.addEventListener('click', async (event) => {
            event.preventDefault();

            try {
                await fetch('/api/auth/logout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });
                window.location.href = '/login';
            } catch (error) {
                console.error('No fue posible cerrar la sesión:', error);
            }
        });

        item.replaceChildren(enlace);
        item.hidden = false;
    } catch (error) {
        item.hidden = false;
    }
});
