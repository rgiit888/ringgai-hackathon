import { db } from "@/lib/db";

export async function GET() {
  const calls = await db.followUpCall.findMany({
    include: {
      patient: { select: { id: true, name: true, phone: true } },
      signals: true,
    },
    orderBy: { scheduledFor: "desc" },
  });

  return Response.json(calls);
}
