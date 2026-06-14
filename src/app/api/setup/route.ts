import {
  getVoices,
  getWorkspaceNumbers,
  getAgents,
  createOutboundAgent,
  createInboundAgent,
  attachInboundNumber,
  setupWebhook,
  configureAgentTools,
} from "@/lib/ringg-setup";

export async function GET() {
  try {
    const [voices, numbers, agents] = await Promise.all([
      getVoices("hi-IN"),
      getWorkspaceNumbers(),
      getAgents(),
    ]);

    return Response.json({
      voices: voices?.data || voices,
      numbers: numbers?.data || numbers,
      agents: agents?.data || agents,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to fetch Ringg data" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const body = await request.json();
  const { action, voiceId, agentId, numberId, webhookBaseUrl } = body;

  try {
    switch (action) {
      case "create_outbound_agent": {
        if (!voiceId) return Response.json({ error: "voiceId required" }, { status: 400 });
        const result = await createOutboundAgent(voiceId);
        return Response.json({ success: true, agent: result });
      }

      case "create_inbound_agent": {
        if (!voiceId) return Response.json({ error: "voiceId required" }, { status: 400 });
        const result = await createInboundAgent(voiceId);
        return Response.json({ success: true, agent: result });
      }

      case "attach_inbound_number": {
        if (!agentId || !numberId)
          return Response.json({ error: "agentId and numberId required" }, { status: 400 });
        const result = await attachInboundNumber(agentId, numberId);
        return Response.json({ success: true, result });
      }

      case "setup_webhook": {
        if (!agentId || !webhookBaseUrl)
          return Response.json({ error: "agentId and webhookBaseUrl required" }, { status: 400 });
        const callbackUrl = `${webhookBaseUrl}/api/webhooks/call-complete`;
        const result = await setupWebhook(agentId, callbackUrl);
        return Response.json({ success: true, result });
      }

      case "configure_tools": {
        if (!agentId || !webhookBaseUrl)
          return Response.json({ error: "agentId and webhookBaseUrl required" }, { status: 400 });
        const result = await configureAgentTools(agentId, webhookBaseUrl);
        return Response.json({ success: true, result });
      }

      case "full_setup": {
        if (!voiceId || !webhookBaseUrl)
          return Response.json({ error: "voiceId and webhookBaseUrl required" }, { status: 400 });

        const outbound = await createOutboundAgent(voiceId);
        const outboundId = outbound?.data?.id || outbound?.id;

        const inbound = await createInboundAgent(voiceId);
        const inboundId = inbound?.data?.id || inbound?.id;

        if (outboundId) {
          await setupWebhook(outboundId, `${webhookBaseUrl}/api/webhooks/call-complete`);
        }

        if (inboundId) {
          await setupWebhook(inboundId, `${webhookBaseUrl}/api/webhooks/call-complete`);
          await configureAgentTools(inboundId, webhookBaseUrl);

          if (numberId) {
            await attachInboundNumber(inboundId, numberId);
          }
        }

        return Response.json({
          success: true,
          outbound_agent_id: outboundId,
          inbound_agent_id: inboundId,
          message: "Both agents created and configured. Update your .env with the agent IDs.",
        });
      }

      default:
        return Response.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Setup failed" },
      { status: 500 }
    );
  }
}
