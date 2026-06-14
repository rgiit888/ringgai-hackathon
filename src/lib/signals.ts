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

export async function extractSignals(
  transcript: string,
  medications: MedicationInfo[]
): Promise<ExtractedSignal[]> {
  const medicationsList = medications
    .map((m) => `- ${m.name} ${m.dose}, ${m.frequency}, ${m.foodInstruction}`)
    .join("\n");

  const prompt = `You are analyzing a medication follow-up call transcript. Extract signals about medication adherence and patient health.

Patient medications:
${medicationsList}

Transcript:
${transcript}

For each relevant observation, output a JSON array of signals:
[
  {
    "type": "adherence" | "side_effect" | "missed_dose" | "red_flag",
    "status": "ok" | "watch" | "alert",
    "evidenceQuote": "exact quote from patient",
    "medicationName": "name of medication or null"
  }
]

Rules:
- "ok" = patient is taking medication correctly, no issues
- "watch" = minor issue (occasionally forgot, mild side effect like dizziness, nausea)
- "alert" = serious concern (stopped taking, severe side effect, red flag symptom like chest pain, breathlessness, fall)
- Always include the exact patient quote as evidence
- If patient didn't discuss a medication, output an "adherence" signal with status "ok" only if they confirmed taking it
- For general wellbeing concerns not tied to a specific med, set medicationName to null
- Be conservative: if unsure, use "watch" not "ok"

Return ONLY the JSON array, no other text.`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    console.error("Signal extraction failed:", await response.text());
    return [];
  }

  const data = await response.json();
  const text = data.content[0]?.text || "[]";

  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];
    return JSON.parse(jsonMatch[0]) as ExtractedSignal[];
  } catch {
    console.error("Failed to parse signals:", text);
    return [];
  }
}
