const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
    // Get token from header
    const token = req.header('x-auth-token');

    // Check if no token
    if (!token) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }

    // Verify token
    try {
        console.log('Auth Middleware: Verifying token...');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded.user;
        console.log('Auth Middleware: User ID ->', req.user.id);
        next();
    } catch (err) {
        console.error('Auth Middleware: Verification failed ->', err.message);
        res.status(401).json({ msg: 'Token is not valid' });
    }
};
