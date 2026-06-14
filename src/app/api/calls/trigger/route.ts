import { db } from "@/lib/db";
import { initiateFollowUpCall } from "@/lib/ringg";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { patientId } = body;

  let pendingCalls;

  if (patientId) {
    pendingCalls = await db.followUpCall.findMany({
      where: { patientId, status: "pending" },
      include: {
        patient: {
          include: {
            prescriptions: {
              include: { medications: true, doctor: true },
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
        },
      },
    });
  } else {
    pendingCalls = await db.followUpCall.findMany({
      where: { status: "pending" },
      include: {
        patient: {
          include: {
            prescriptions: {
              include: { medications: true, doctor: true },
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
        },
      },
    });
  }

  if (pendingCalls.length === 0) {
    return Response.json({ message: "No pending calls to trigger" }, { status: 200 });
  }

  const results = [];

  for (const call of pendingCalls) {
    const prescription = call.patient.prescriptions[0];
    if (!prescription) continue;

    try {
      const ringgResponse = await initiateFollowUpCall({
        patient: {
          name: call.patient.name,
          phone: call.patient.phone,
          language: call.patient.language,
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
        data: {
          status: "initiated",
          ringgCallId: callId,
        },
      });

      results.push({ callId: call.id, status: "initiated", ringgResponse });
    } catch (error) {
      results.push({
        callId: call.id,
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return Response.json({ triggered: results.length, results });
}
