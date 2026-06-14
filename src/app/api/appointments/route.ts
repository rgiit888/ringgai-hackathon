import { db } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patientId");

  const where = patientId ? { patientId } : {};

  const appointments = await db.appointment.findMany({
    where,
    include: { patient: true },
    orderBy: { slot: "asc" },
  });

  return Response.json(appointments);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { patientId, slot, source, notes } = body;

  if (!patientId || !slot) {
    return Response.json(
      { error: "patientId and slot are required" },
      { status: 400 }
    );
  }

  const appointment = await db.appointment.create({
    data: {
      patientId,
      slot: new Date(slot),
      status: "booked",
      source: source || "staff",
      notes,
    },
  });

  return Response.json(appointment, { status: 201 });
}
