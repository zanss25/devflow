const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role [${req.user ? req.user.role : 'tamu'}] tidak memiliki hak akses untuk tindakan ini`,
      });
    }
    next();
  };
};

module.exports = { authorize };
