import { db } from "@/lib/db";
import { extractSignals } from "@/lib/signals";

export async function POST(request: Request) {
  const body = await request.json();
  const { callId, callType } = body;

  if (!callId) {
    return Response.json({ error: "callId is required" }, { status: 400 });
  }

  let transcript: string | null = null;
  let patientId: string | null = null;
  let medications: { name: string; dose: string; frequency: string; foodInstruction: string }[] = [];

  if (callType === "inbound") {
    const call = await db.inboundCall.findUnique({
      where: { id: callId },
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
    if (!call) return Response.json({ error: "Call not found" }, { status: 404 });
    transcript = call.transcript;
    patientId = call.patientId;
    medications = call.patient?.prescriptions[0]?.medications || [];
  } else {
    const call = await db.followUpCall.findUnique({
      where: { id: callId },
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
    if (!call) return Response.json({ error: "Call not found" }, { status: 404 });
    transcript = call.transcript;
    patientId = call.patientId;
    medications = call.patient.prescriptions[0]?.medications || [];
  }

  if (!transcript) {
    return Response.json({ error: "No transcript available" }, { status: 400 });
  }

  const analysis = await extractSignals(transcript, medications);

  // Save summary/nextSteps if it's a follow-up call
  if (callType !== "inbound" && (analysis.summary || analysis.nextSteps.length > 0)) {
    await db.followUpCall.update({
      where: { id: callId },
      data: {
        summary: analysis.summary || null,
        nextSteps: analysis.nextSteps.length > 0 ? JSON.stringify(analysis.nextSteps) : null,
      },
    });
  }

  for (const signal of analysis.signals) {
    const data: Record<string, unknown> = {
      type: signal.type,
      status: signal.status,
      evidenceQuote: signal.evidenceQuote,
      medicationName: signal.medicationName,
    };

    if (callType === "inbound") {
      data.inboundCallId = callId;
    } else {
      data.followUpCallId = callId;
    }

    await db.signal.create({ data: data as never });

    if (signal.status === "alert" && patientId) {
      await db.alert.create({
        data: {
          patientId,
          callId,
          severity: signal.type === "red_flag" ? "critical" : "high",
          message: `${signal.type}: "${signal.evidenceQuote}"`,
        },
      });
    }
  }

  return Response.json({ extracted: analysis.signals.length, signals: analysis.signals, summary: analysis.summary, nextSteps: analysis.nextSteps });
}
