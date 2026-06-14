import { db } from "@/lib/db";
import { initiateFollowUpCall } from "@/lib/ringg";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { patientId } = body;

  // If a specific patient is requested, create a new call and trigger immediately
  if (patientId) {
    const patient = await db.patient.findUnique({
      where: { id: patientId },
      include: {
        prescriptions: {
          include: { medications: true, doctor: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!patient) {
      return Response.json({ error: "Patient not found" }, { status: 404 });
    }

    const prescription = patient.prescriptions[0];
    if (!prescription) {
      return Response.json({ error: "No prescription found for patient" }, { status: 400 });
    }

    const call = await db.followUpCall.create({
      data: {
        patientId: patient.id,
        scheduledFor: new Date(),
        status: "pending",
      },
    });

    try {
      const ringgResponse = await initiateFollowUpCall({
        patient: {
          name: patient.name,
          phone: patient.phone,
          language: patient.language,
        },
        medications: prescription.medications.map((m) => ({
          name: m.name,
          dose: m.dose,
          frequency: m.frequency,
          foodInstruction: m.foodInstruction,
        })),
        doctor: { name: prescription.doctor.name },
      });

      const callId =
        ringgResponse.data?.call_id || ringgResponse.call_id || ringgResponse.id;

      await db.followUpCall.update({
        where: { id: call.id },
        data: { status: "initiated", ringgCallId: callId },
      });

      return Response.json({ triggered: 1, results: [{ callId: call.id, status: "initiated", ringgResponse }] });
    } catch (error) {
      await db.followUpCall.update({
        where: { id: call.id },
        data: { status: "failed" },
      });
      return Response.json({ triggered: 0, results: [{ callId: call.id, status: "failed", error: error instanceof Error ? error.message : "Unknown error" }] });
    }
  }

  // Bulk trigger: create a new call for each patient with a prescription and trigger
  const patients = await db.patient.findMany({
    include: {
      prescriptions: {
        include: { medications: true, doctor: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const results = [];

  for (const patient of patients) {
    const prescription = patient.prescriptions[0];
    if (!prescription) continue;

    const call = await db.followUpCall.create({
      data: {
        patientId: patient.id,
        scheduledFor: new Date(),
        status: "pending",
      },
    });

    try {
      const ringgResponse = await initiateFollowUpCall({
        patient: {
          name: patient.name,
          phone: patient.phone,
          language: patient.language,
        },
        medications: prescription.medications.map((m) => ({
          name: m.name,
          dose: m.dose,
          frequency: m.frequency,
          foodInstruction: m.foodInstruction,
        })),
        doctor: { name: prescription.doctor.name },
      });

      const callId =
        ringgResponse.data?.call_id || ringgResponse.call_id || ringgResponse.id;

      await db.followUpCall.update({
        where: { id: call.id },
        data: { status: "initiated", ringgCallId: callId },
      });

      results.push({ callId: call.id, status: "initiated" });
    } catch (error) {
      await db.followUpCall.update({
        where: { id: call.id },
        data: { status: "failed" },
      });
      results.push({
        callId: call.id,
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return Response.json({ triggered: results.filter(r => r.status === "initiated").length, results });
}
