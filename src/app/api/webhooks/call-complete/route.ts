import { db } from "@/lib/db";
import { extractSignals } from "@/lib/signals";

export async function POST(request: Request) {
  const payload = await request.json();

  const callId = payload.call_id || payload.id;
  const transcript = payload.transcript || payload.conversation_transcript || "";
  const audioUrl = payload.audio_recording || payload.audio_url || null;
  const duration = payload.call_duration || payload.duration || null;
  const callType = payload.call_type || "outbound";

  if (callType === "inbound" || payload.direction === "inbound") {
    const fromNumber = payload.from_number || payload.caller_number;

    const patient = fromNumber
      ? await db.patient.findFirst({ where: { phone: fromNumber } })
      : null;

    const inboundCall = await db.inboundCall.create({
      data: {
        patientId: patient?.id || null,
        ringgCallId: callId,
        fromNumber,
        transcript: typeof transcript === "string" ? transcript : JSON.stringify(transcript),
        intent: payload.intent || null,
        resolution: "pending",
      },
    });

    if (patient && transcript) {
      const prescription = await db.prescription.findFirst({
        where: { patientId: patient.id },
        include: { medications: true },
        orderBy: { createdAt: "desc" },
      });

      if (prescription) {
        const signals = await extractSignals(
          typeof transcript === "string" ? transcript : JSON.stringify(transcript),
          prescription.medications
        );

        for (const signal of signals) {
          await db.signal.create({
            data: {
              inboundCallId: inboundCall.id,
              type: signal.type,
              status: signal.status,
              evidenceQuote: signal.evidenceQuote,
              medicationName: signal.medicationName,
            },
          });

          if (signal.status === "alert") {
            await db.alert.create({
              data: {
                patientId: patient.id,
                callId: inboundCall.id,
                severity: signal.type === "red_flag" ? "critical" : "high",
                message: `${signal.type}: "${signal.evidenceQuote}"`,
              },
            });
          }
        }
      }
    }

    return Response.json({ received: true, type: "inbound", id: inboundCall.id });
  }

  const followUpCall = await db.followUpCall.findFirst({
    where: { ringgCallId: callId },
    include: {
      patient: {
        include: {
          prescriptions: {
            include: { medications: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  if (!followUpCall) {
    return Response.json({ error: "Call not found" }, { status: 404 });
  }

  await db.followUpCall.update({
    where: { id: followUpCall.id },
    data: {
      status: "completed",
      transcript: typeof transcript === "string" ? transcript : JSON.stringify(transcript),
      audioUrl,
      duration,
      completedAt: new Date(),
    },
  });

  const prescription = followUpCall.patient.prescriptions[0];
  if (prescription && transcript) {
    const signals = await extractSignals(
      typeof transcript === "string" ? transcript : JSON.stringify(transcript),
      prescription.medications
    );

    for (const signal of signals) {
      await db.signal.create({
        data: {
          followUpCallId: followUpCall.id,
          type: signal.type,
          status: signal.status,
          evidenceQuote: signal.evidenceQuote,
          medicationName: signal.medicationName,
        },
      });

      if (signal.status === "alert") {
        await db.alert.create({
          data: {
            patientId: followUpCall.patientId,
            callId: followUpCall.id,
            severity: signal.type === "red_flag" ? "critical" : "high",
            message: `${signal.type}: "${signal.evidenceQuote}"`,
          },
        });
      }
    }
  }

  return Response.json({ received: true, type: "outbound", id: followUpCall.id });
}
