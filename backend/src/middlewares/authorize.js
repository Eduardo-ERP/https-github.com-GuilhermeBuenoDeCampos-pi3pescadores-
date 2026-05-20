const AppError = require('./appError');

module.exports = function authorize(roles = []) {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];

  return (req, res, next) => {
    const userRole = req.user?.tipo_usuario;

    if (!userRole || !allowedRoles.includes(userRole)) {
      return next(new AppError(403, 'Access restricted to authorized management users'));
    }

    return next();
  };
};
