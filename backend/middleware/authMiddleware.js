/**
 * Placeholder authentication middleware.
 * TODO (Hajarabee / Samatha): Implement JWT verification for Admin/Volunteer routes
 * before deploying beyond local hackathon demos.
 */
export function requireAuthPlaceholder(req, _res, next) {
  // Currently allows local demo access while tagging the request as unauthenticated demo mode.
  req.user = {
    role: 'demo-admin',
    authenticated: false,
    note: 'Auth middleware is a placeholder (in development).',
  };
  next();
}
