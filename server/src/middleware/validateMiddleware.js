import { ApiError } from '../utils/ApiError.js';

/**
 * Validates `req.body`, `req.params`, or `req.query` using a Zod schema.
 * Stores parsed output in `req.validated[source]` (Express 5-safe).
 */
export function validateRequest(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ApiError(400, 'Request validation failed.', details, 'VALIDATION_ERROR'));
    }

    req.validated = {
      ...req.validated,
      [source]: result.data,
    };

    if (source === 'body') {
      req.body = result.data;
    }

    return next();
  };
}
