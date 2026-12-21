/**
 * Wraps async route handlers/middleware so rejected promises forward to Express error handling.
 */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
