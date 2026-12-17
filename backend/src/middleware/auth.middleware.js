const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer '))
    return res.status(401).json({ message: 'Not authorized' });

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Token invalid or expired' });
  }
};

// Role-based authorization — role ALWAYS comes from the verified JWT (req.user),
// never from request bodies. Usage: router.post('/', protect, authorize('teacher','hod'), handler)
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !req.user.role)
    return res.status(401).json({ message: 'Not authorized' });
  if (!roles.includes(req.user.role))
    return res.status(403).json({ message: 'Forbidden: insufficient permissions' });
  next();
};

module.exports = protect;
module.exports.protect = protect;
module.exports.authorize = authorize;
