const requireAuth = (req, res, next) => {
    const usuario = req.session?.user;

    if (!usuario?.id || !usuario?.correo) {
        if (req.session?.destroy) {
            req.session.destroy(() => {});
        }

        if (req.accepts('html')) {
            return res.redirect('/login');
        }

        return res.status(401).json({
            mensaje: 'Debes iniciar sesión para continuar.'
        });
    }

    req.user = usuario;
    next();
};

module.exports = { requireAuth };
