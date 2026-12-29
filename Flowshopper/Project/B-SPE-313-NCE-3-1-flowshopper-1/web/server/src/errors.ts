// Format d'erreur commun à toute l'API (docs/api-conventions.md) :
// { "error": { "code": "product_not_found", "message": "...", "details": {...} } }
import type { ErrorRequestHandler } from 'express';

export type ErrorDetails = Record<string, unknown>;

export class ApiError extends Error {
  status: number;
  code: string;
  details?: ErrorDetails;

  constructor(status: number, code: string, message: string, details?: ErrorDetails) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (code: string, message: string, details?: ErrorDetails) =>
  new ApiError(404, code, message, details);
export const badRequest = (code: string, message: string, details?: ErrorDetails) =>
  new ApiError(400, code, message, details);

// Middleware Express : dernier de la chaîne, transforme toute erreur en réponse JSON.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) },
    });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'invalid_json', message: 'Corps de requête JSON invalide' } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: 'internal_error', message: 'Erreur interne du serveur' } });
};
