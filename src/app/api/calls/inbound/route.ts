import { db } from "@/lib/db";

export async function GET() {
  const calls = await db.inboundCall.findMany({
    include: {
      patient: { select: { id: true, name: true } },
    },
    orderBy: { startedAt: "desc" },
  });

  return Response.json(
    calls.map((c) => ({ ...c, createdAt: c.startedAt }))
  );
}
