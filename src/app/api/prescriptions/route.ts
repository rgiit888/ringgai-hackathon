import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json();
  const { patientId, doctorId, notes, medications } = body;

  if (!patientId || !doctorId || !medications || medications.length === 0) {
    return NextResponse.json(
      { error: "patientId, doctorId, and at least one medication are required" },
      { status: 400 }
    );
  }

  // Create prescription with medications
  const prescription = await db.prescription.create({
    data: {
      patientId,
      doctorId,
      notes: notes || null,
      medications: {
        create: medications.map(
          (med: {
            name: string;
            dose: string;
            frequency: string;
            durationDays: number;
            foodInstruction: string;
          }) => ({
            name: med.name,
            dose: med.dose,
            frequency: med.frequency,
            durationDays: med.durationDays,
            foodInstruction: med.foodInstruction,
          })
        ),
      },
    },
    include: {
      medications: true,
    },
  });

  // Schedule a follow-up call for tomorrow at 10am IST
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  // Set to 10:00 AM IST (04:30 UTC)
  tomorrow.setUTCHours(4, 30, 0, 0);

  await db.followUpCall.create({
    data: {
      patientId,
      scheduledFor: tomorrow,
      status: "pending",
    },
  });

  return NextResponse.json(prescription, { status: 201 });
}
