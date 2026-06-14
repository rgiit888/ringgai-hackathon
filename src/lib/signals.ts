interface MedicationInfo {
  name: string;
  dose: string;
  frequency: string;
  foodInstruction: string;
}

export interface ExtractedSignal {
  type: "adherence" | "side_effect" | "missed_dose" | "red_flag";
  status: "ok" | "watch" | "alert";
  evidenceQuote: string;
  medicationName: string | null;
}

export interface CallAnalysis {
  signals: ExtractedSignal[];
  summary: string;
  nextSteps: string[];
}

export async function extractSignals(
  transcript: string,
  medications: MedicationInfo[]
): Promise<CallAnalysis> {
  const medicationsList = medications
    .map((m) => `- ${m.name} ${m.dose}, ${m.frequency}, ${m.foodInstruction}`)
    .join("\n");

  const prompt = `You are analyzing a medication follow-up call transcript between a clinic assistant (Saathi) and a patient. Extract signals and produce a doctor-ready summary.

Patient medications:
${medicationsList}

Transcript:
${transcript}

Return a JSON object with this structure:
{
  "signals": [
    {
      "type": "adherence" | "side_effect" | "missed_dose" | "red_flag",
      "status": "ok" | "watch" | "alert",
      "evidenceQuote": "exact quote from patient",
      "medicationName": "name of medication or null"
    }
  ],
  "summary": "2-3 sentence summary of the call for the doctor. Focus on: is patient taking meds? any problems reported? patient's general state.",
  "nextSteps": ["actionable next step 1", "actionable next step 2"]
}

Signal rules:
- "ok" = patient is taking medication correctly, no issues
- "watch" = minor issue (occasionally forgot, mild side effect like dizziness, nausea)
- "alert" = serious concern (stopped taking, severe side effect, red flag symptom)
- Always include the exact patient quote as evidence
- Be conservative: if unsure, use "watch" not "ok"

Summary rules:
- Write from the perspective of informing the doctor
- Be concise and clinical
- Mention specific medications by name

Next steps rules:
- 1-4 actionable items for the doctor/clinic
- Examples: "Monitor for continued dizziness", "Schedule in-person follow-up", "No action needed - patient adherent", "Consider dose adjustment discussion for [med]"
- If everything is fine, a single "No action needed — patient adherent and well" is sufficient

Return ONLY the JSON object, no other text.`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    console.error("Signal extraction failed:", await response.text());
    return { signals: [], summary: "", nextSteps: [] };
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content || "{}";

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { signals: [], summary: "", nextSteps: [] };
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      signals: parsed.signals || [],
      summary: parsed.summary || "",
      nextSteps: parsed.nextSteps || [],
    };
  } catch {
    console.error("Failed to parse analysis:", text);
    return { signals: [], summary: "", nextSteps: [] };
  }
}
