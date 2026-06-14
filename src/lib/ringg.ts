const RINGG_BASE = process.env.RINGG_BASE_URL;
const RINGG_KEY = process.env.RINGG_API_KEY;

interface InitiateCallParams {
  patient: { name: string; phone: string; language: string };
  medications: { name: string; dose: string; frequency: string; foodInstruction: string }[];
  doctor: { name: string };
  nextAppointment?: string;
  lastCallSummary?: string;
}

export async function initiateFollowUpCall(params: InitiateCallParams) {
  const medicationsBlock = params.medications
    .map((m, i) => `${i + 1}) ${m.name} ${m.dose} — ${m.frequency}, ${m.foodInstruction}`)
    .join("\n");

  const response = await fetch(`${RINGG_BASE}/calling/outbound/individual`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": RINGG_KEY!,
    },
    body: JSON.stringify({
      name: params.patient.name,
      mobile_number: params.patient.phone,
      agent_id: process.env.RINGG_OUTBOUND_AGENT_ID,
      from_number_id: process.env.RINGG_FROM_NUMBER_ID,
      custom_args_values: {
        callee_name: params.patient.name,
        mobile_number: params.patient.phone,
        patient_name: params.patient.name,
        doctor_name: params.doctor.name,
        language: params.patient.language,
        medications_block: medicationsBlock,
        next_appointment: params.nextAppointment || "Not scheduled",
        last_call_summary: params.lastCallSummary || "First call",
      },
      callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/call-complete`,
      call_config: {
        max_call_length: 300,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Ringg API error: ${response.status} - ${error}`);
  }

  return response.json();
}
