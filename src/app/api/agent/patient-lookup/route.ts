import { db } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get("phone");

  if (!phone) {
    return Response.json({ found: false, error: "phone parameter required" }, { status: 400 });
  }

  const patient = await db.patient.findFirst({
    where: { phone },
    include: {
      prescriptions: {
        include: { medications: true, doctor: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      appointments: {
        where: { status: "booked" },
        orderBy: { slot: "asc" },
        take: 1,
      },
      clinic: true,
    },
  });

  if (!patient) {
    return Response.json({ found: false });
  }

  const prescription = patient.prescriptions[0];
  const medications_block = prescription
    ? prescription.medications
        .map(
          (m, i) =>
            `${i + 1}) ${m.name} ${m.dose} — ${m.frequency}, ${m.foodInstruction}`
        )
        .join(". ")
    : "No active prescription on file.";

  const openAppointment = patient.appointments[0];

  const now = new Date();
  const available_slots = [];
  for (let i = 1; i <= 5; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    date.setHours(10, 0, 0, 0);
    available_slots.push(date.toISOString().slice(0, 16).replace("T", " "));
    const afternoon = new Date(date);
    afternoon.setHours(16, 30, 0, 0);
    available_slots.push(afternoon.toISOString().slice(0, 16).replace("T", " "));
  }

  return Response.json({
    found: true,
    patient_name: patient.name,
    language: patient.language,
    doctor_name: prescription?.doctor?.name || "Doctor",
    clinic_name: patient.clinic.name,
    medications_block,
    open_appointment: openAppointment
      ? openAppointment.slot.toISOString().slice(0, 16).replace("T", " ")
      : null,
    available_slots: available_slots.slice(0, 6),
  });
}
