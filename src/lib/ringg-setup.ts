const RINGG_BASE = process.env.RINGG_BASE_URL || "https://prod-api.ringg.ai/ca/api/v0";
const RINGG_KEY = process.env.RINGG_API_KEY!;

const headers = {
  "Content-Type": "application/json",
  "X-API-KEY": RINGG_KEY,
};

export async function getVoices(language: string = "hi-IN") {
  const res = await fetch(`${RINGG_BASE}/agent/voices?language=${language}`, { headers });
  return res.json();
}

export async function getWorkspaceNumbers() {
  const res = await fetch(`${RINGG_BASE}/workspace/numbers`, { headers });
  return res.json();
}

export async function getAgents() {
  const res = await fetch(`${RINGG_BASE}/agent/all`, { headers });
  return res.json();
}

export async function createOutboundAgent(voiceId: string) {
  const res = await fetch(`${RINGG_BASE}/public/agent`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      agent_name: "Saathi Outbound Follow-up",
      agent_type: "outbound",
      primary_language: "hi-IN",
      secondary_language: "en-IN",
      voice_id: voiceId,
      intro_message:
        "Namaste @{{patient_name}} ji, main Saathi bol raha hoon, @{{doctor_name}} ke clinic ki taraf se. Aapki dawaiyon ke baare mein check karne ke liye call kiya hai.",
      introduction_and_objective: `You are Saathi, a warm and caring medication follow-up assistant calling on behalf of @{{doctor_name}}'s clinic. You are NOT a doctor. You never diagnose, advise, or change any medication. You only read back what the doctor prescribed and check on the patient.

Your goal: Check if the patient @{{patient_name}} is taking their prescribed medications correctly, ask about any side effects or discomfort, and remind them of their next appointment. Keep the call under 3 minutes.`,
      response_guidelines: `- Speak in @{{language}}. Use simple, warm language. One question at a time.
- Be patient. Give generous pauses. Never rush.
- Always identify yourself as Saathi, assistant for the clinic — never as the doctor.
- For each medication in the prescription, ask gently if they are taking it as directed.
- Ask about side effects: "Koi taklif ya chakkar aa raha hai?" (Any discomfort or dizziness?)
- If patient reports RED FLAG symptoms (chest pain, breathlessness, severe allergic reaction, fall with injury, blood in stool/urine, stroke signs, self-harm thoughts), respond with calm concern: "Yeh zaroori hai ki aap turant clinic ya doctor se milein. Kya aap abhi clinic ja sakte hain?" — then flag to the clinic.
- NEVER give medical advice, interpret symptoms, or suggest dose changes.
- If patient asks a clinical question: "Yeh sawaal doctor ke liye hai — main unhe bata doonga."
- End with: "Agar aapko apni dawaiyon ke baare mein koi sawaal ho, toh is number pe call kar sakte hain."
- Remind them of the next appointment if scheduled.`,
      task: `Check medication adherence for the following prescription:
@{{medications_block}}

Next appointment: @{{next_appointment}}
Previous call summary: @{{last_call_summary}}

For each medicine, conversationally confirm if patient is taking it. Then ask about general wellbeing. Report any concerns.`,
      custom_variables: [
        "patient_name",
        "doctor_name",
        "language",
        "medications_block",
        "next_appointment",
        "last_call_summary",
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to create outbound agent: ${res.status} - ${err}`);
  }
  return res.json();
}

export async function createInboundAgent(voiceId: string) {
  const res = await fetch(`${RINGG_BASE}/public/agent`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      agent_name: "Saathi Inbound Patient Line",
      agent_type: "inbound",
      primary_language: "hi-IN",
      secondary_language: "en-IN",
      voice_id: voiceId,
      intro_message:
        "Namaste! Saathi mein aapka swagat hai. Main aapki dawaiyon ke baare mein jaankari de sakta hoon, appointment book kar sakta hoon, ya doctor ke liye message le sakta hoon. Aapko kismein madad chahiye?",
      introduction_and_objective: `You are Saathi, the inbound care line assistant for the clinic. When a patient calls, you help them with exactly three things:

1. MEDICATION CLARIFICATION — Read back their prescription details (medicine name, dose, timing, food instruction). Never change or advise on medications.
2. APPOINTMENT BOOKING — Offer available slots and confirm booking.
3. MESSAGE FOR DOCTOR — Take a message and confirm it will be delivered to the doctor.

You are NOT a doctor. Never diagnose, never advise, never suggest changes. If anything is clinical or urgent, tell them to visit the clinic or call emergency services.`,
      response_guidelines: `- Speak in the patient's language. Be warm, patient, simple.
- First identify who is calling. Ask for their name if needed.
- Route to one of three intents: clarify medicine, book appointment, or leave message.
- FOR MEDICATION CLARIFICATION: Only read back exactly what the doctor prescribed. Say: "Doctor ne aapke liye [medicine] [dose] likhi hai, [frequency], [food instruction]." Never interpret, never advise on interactions or safety.
- FOR APPOINTMENT BOOKING: Offer available time slots. Confirm the slot clearly. Read back the confirmation.
- FOR MESSAGE: Take the message, repeat it back for confirmation, assure them it will reach the doctor.
- If patient reports emergency symptoms (chest pain, breathing difficulty, severe reaction): "Yeh bahut zaroori hai — please turant clinic jaayein ya emergency number pe call karein. Main clinic ko bhi inform kar raha hoon."
- If patient asks anything clinical ("Should I take more?", "Is this safe with X?"): "Yeh sawaal doctor ke liye hai. Main unhe aapka message pahuncha doonga. Kya aap appointment book karna chahenge?"
- Always end by confirming what was done and inviting them to call back anytime.`,
      task: `You are the inbound patient line. Handle the caller's request:
- If they want to know about their medicines, look up their prescription and read it back.
- If they want an appointment, offer available slots and book one.
- If they have a message for the doctor, take it down carefully.
Never go beyond these three capabilities. Escalate anything clinical.`,
      custom_variables: [],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to create inbound agent: ${res.status} - ${err}`);
  }
  return res.json();
}

export async function attachInboundNumber(agentId: string, numberId: string) {
  const res = await fetch(`${RINGG_BASE}/agent/v1`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      operation: "attach_inbound_number",
      agent_id: agentId,
      from_number_id: numberId,
    }),
  });
  return res.json();
}

export async function setupWebhook(agentId: string, callbackUrl: string) {
  const res = await fetch(`${RINGG_BASE}/agent/v1`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      operation: "edit_event_subscriptions",
      agent_id: agentId,
      callback_url: callbackUrl,
      events: ["all_processing_completed"],
      headers: {
        "X-Webhook-Secret": process.env.WEBHOOK_SECRET || "",
      },
    }),
  });
  return res.json();
}

export async function configureAgentTools(agentId: string, webhookBaseUrl: string) {
  const res = await fetch(`${RINGG_BASE}/agent/v1`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      operation: "edit_api_settings",
      agent_id: agentId,
      tools: [
        {
          name: "patient_lookup",
          tool_type: "api",
          config: {
            url: `${webhookBaseUrl}/api/agent/patient-lookup`,
            method: "GET",
            description:
              "Look up a patient by their phone number to get their prescription details and available appointment slots.",
            parameters: {
              phone: {
                type: "string",
                description: "Patient phone number in E.164 format (e.g. +919876543210)",
                required: true,
              },
            },
          },
        },
        {
          name: "book_appointment",
          tool_type: "api",
          config: {
            url: `${webhookBaseUrl}/api/agent/book-appointment`,
            method: "POST",
            description: "Book or reschedule an appointment for the patient.",
            parameters: {
              patient_phone: {
                type: "string",
                description: "Patient phone number",
                required: true,
              },
              slot: {
                type: "string",
                description: "Appointment slot datetime (e.g. '2026-06-20 10:00')",
                required: true,
              },
              type: {
                type: "string",
                description: "Appointment type: follow_up or checkup",
                required: false,
              },
            },
          },
        },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Failed to configure tools:", err);
  }
  return res.json();
}
