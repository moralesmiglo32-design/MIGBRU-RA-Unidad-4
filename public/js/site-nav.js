document.addEventListener('DOMContentLoaded', () => {
    const navigation = document.getElementById('nav-links');

    if (!navigation) {
        return;
    }

    const links = [
        { label: 'Inicio', href: '/' },
        { label: 'Productos', href: '/products' },
        { label: 'Buscar', href: '/search' },
        { label: 'Iniciar sesión', href: '/login' },
        { label: 'Crear cuenta', href: '/register' }
    ];

    navigation.replaceChildren();

    links.forEach(({ label, href }) => {
        const item = document.createElement('li');
        const link = document.createElement('a');

        link.href = href;
        link.textContent = label;

        if (window.location.pathname === href) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }

        item.appendChild(link);
        navigation.appendChild(item);
    });
});
