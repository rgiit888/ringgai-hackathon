import { db } from "@/lib/db";
import { extractSignals } from "@/lib/signals";

const RINGG_BASE = process.env.RINGG_BASE_URL;
const RINGG_KEY = process.env.RINGG_API_KEY;

function flattenTranscript(transcript: unknown): string {
  if (typeof transcript === "string") {
    try {
      const parsed = JSON.parse(transcript);
      if (Array.isArray(parsed)) return flattenTranscript(parsed);
    } catch {
      return transcript;
    }
  }
  if (Array.isArray(transcript)) {
    return transcript
      .map((turn) => {
        if (turn.bot) return `Agent: ${turn.bot}`;
        if (turn.user) return `Patient: ${turn.user}`;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return JSON.stringify(transcript);
}

export async function POST() {
  const calls = await db.followUpCall.findMany({
    where: {
      ringgCallId: { not: null },
      transcript: null,
    },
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

  if (calls.length === 0) {
    return Response.json({ message: "No calls to sync", synced: 0 });
  }

  const results = [];

  for (const call of calls) {
    try {
      const res = await fetch(
        `${RINGG_BASE}/calling/call-details?id=${call.ringgCallId}`,
        { headers: { "x-api-key": RINGG_KEY! } }
      );

      if (!res.ok) {
        results.push({ id: call.id, status: "fetch_failed" });
        continue;
      }

      const json = await res.json();
      const data = json.data || json;

      const rawTranscript = data.transcription_url || data.transcript || data.conversation_transcript;
      if (!rawTranscript) {
        results.push({ id: call.id, status: "no_transcript" });
        continue;
      }

      const transcript = flattenTranscript(rawTranscript);
      const duration = data.call_duration ? Math.round(data.call_duration) : null;
      const audioUrl = data.recording_url || null;
      const callStatus = data.call_status === "completed" ? "completed" : data.call_status === "failed" ? "failed" : call.status;

      await db.followUpCall.update({
        where: { id: call.id },
        data: {
          transcript,
          duration,
          audioUrl,
          status: callStatus,
          completedAt: callStatus === "completed" ? new Date() : undefined,
        },
      });

      // Extract signals + summary
      const prescription = call.patient.prescriptions[0];
      if (prescription && transcript) {
        const analysis = await extractSignals(transcript, prescription.medications);

        // Save summary and next steps
        await db.followUpCall.update({
          where: { id: call.id },
          data: {
            summary: analysis.summary || null,
            nextSteps: analysis.nextSteps.length > 0 ? JSON.stringify(analysis.nextSteps) : null,
          },
        });

        for (const signal of analysis.signals) {
          await db.signal.create({
            data: {
              followUpCallId: call.id,
              type: signal.type,
              status: signal.status,
              evidenceQuote: signal.evidenceQuote,
              medicationName: signal.medicationName,
            },
          });

          if (signal.status === "alert") {
            await db.alert.create({
              data: {
                patientId: call.patientId,
                callId: call.id,
                severity: signal.type === "red_flag" ? "critical" : "high",
                message: `${signal.type}: "${signal.evidenceQuote}"`,
              },
            });
          }
        }
        results.push({ id: call.id, status: "synced", signals: analysis.signals.length });
      } else {
        results.push({ id: call.id, status: "synced", signals: 0 });
      }
    } catch (e) {
      results.push({ id: call.id, status: "error", error: e instanceof Error ? e.message : "unknown" });
    }
  }

  return Response.json({ synced: results.filter((r) => r.status === "synced").length, results });
}
