document.addEventListener('DOMContentLoaded', () => {
    const footer = document.querySelector('.site-footer');

    if (!footer) {
        return;
    }

    const copyright = document.createElement('p');
    copyright.textContent =
        `© ${new Date().getFullYear()} MIGBRU Technology Store. Todos los derechos reservados.`;

    const tagline = document.createElement('p');
    tagline.textContent = 'Innovación y tecnología para tu día a día.';

    footer.replaceChildren(copyright, tagline);
});
