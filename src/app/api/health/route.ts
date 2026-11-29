export function GET() {
  return Response.json(
    {
      status: "ok",
      service: "webiro-ai-studio",
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  )
}
