import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

/**
 * Zod schema 验证中间件
 */
export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = schema.parse(req[source]);
      req[source] = data;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({
          success: false,
          data: null,
          error: err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; '),
          timestamp: Date.now(),
        });
      }
      next(err);
    }
  };
}
