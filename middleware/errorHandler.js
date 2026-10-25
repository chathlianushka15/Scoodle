// Error-handling middleware: Express knows it's one because it has 4 parameters
module.exports = (err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
};