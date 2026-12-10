export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON payload.',
    });
  }

  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      success: false,
      error: 'Request payload exceeds allowed size limit.',
    });
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {})
      .map((item) => item.message)
      .filter(Boolean)
      .join('; ');
    return res.status(400).json({
      success: false,
      error: details || 'Validation failed.',
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: `Invalid ${err.path || 'resource'} identifier.`,
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      error: `Duplicate value for ${field}.`,
    });
  }

  if (
    err?.name === 'MongooseServerSelectionError' ||
    err?.name === 'MongoNetworkError' ||
    err?.name === 'MongoNetworkTimeoutError' ||
    err?.name === 'MongoNotConnectedError'
  ) {
    return res.status(503).json({
      success: false,
      error: 'Database service is currently unavailable.',
    });
  }

  const statusCode = err?.statusCode || err?.status || 500;
  if (statusCode >= 500) {
    console.error(`[Error] ${err?.name || 'Error'}: ${err?.message || 'Unexpected error'}`);
    return res.status(statusCode).json({
      success: false,
      error: statusCode === 503 ? 'Service temporarily unavailable.' : 'Internal server error',
    });
  }

  return res.status(statusCode).json({
    success: false,
    error: err?.message || 'Request failed.',
  });
}
