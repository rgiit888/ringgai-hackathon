import { db } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json();
  const { patient_phone, phone, slot, type, reason, reschedule_of } = body;
  const patientPhone = patient_phone || phone;

  if (!patientPhone || !slot) {
    return Response.json(
      { status: "error", message: "phone and slot are required" },
      { status: 400 }
    );
  }

  const patient = await db.patient.findFirst({
    where: { phone: patientPhone },
  });

  if (!patient) {
    return Response.json(
      { status: "error", message: "Patient not found" },
      { status: 404 }
    );
  }

  if (reschedule_of) {
    await db.appointment.updateMany({
      where: { id: reschedule_of, patientId: patient.id },
      data: { status: "cancelled" },
    });
  }

  const appointment = await db.appointment.create({
    data: {
      patientId: patient.id,
      slot: new Date(slot),
      status: "booked",
      source: "inbound_call",
      notes: reason || type || "follow_up",
    },
  });

  return Response.json({
    status: "confirmed",
    slot: appointment.slot.toISOString().slice(0, 16).replace("T", " "),
    confirmation_id: `APT-${appointment.id.slice(-4).toUpperCase()}`,
  });
}
