// GET /api/admin/me — 200 when the request carries a valid admin session.
// proxy.ts already rejects requests without one (401), so reaching here means admin.
export function GET() {
  return Response.json({ admin: true })
}
