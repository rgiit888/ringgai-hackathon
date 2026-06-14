import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const patient = await db.patient.findUnique({
    where: { id },
    include: {
      clinic: true,
      prescriptions: {
        orderBy: { createdAt: "desc" },
        include: { medications: true },
      },
      followUpCalls: {
        orderBy: { createdAt: "desc" },
        include: { signals: true },
      },
      inboundCalls: {
        orderBy: { startedAt: "desc" },
      },
      appointments: {
        orderBy: { slot: "desc" },
      },
      alerts: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  }

  return NextResponse.json(patient);
}
