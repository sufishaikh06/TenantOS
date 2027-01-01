// server/middleware/auth.js
const jwt = require('jsonwebtoken');

module.exports = function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // cross-tenant protection: token tenant must match the request's tenant
    if (req.tenant && decoded.tenant !== req.tenant) {
      return res.status(403).json({ message: 'Token not valid for this tenant' });
    }

    req.user = decoded; // { id, role, tenant }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};