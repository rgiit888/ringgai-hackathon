"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Loader2, AlertCircle } from "lucide-react";

interface Voice {
  voice_id: string;
  name: string;
  language: string;
}

interface PhoneNumber {
  id: string;
  number: string;
  is_inbound_enabled?: boolean;
}

interface Agent {
  id: string;
  agent_name: string;
  agent_type: string;
}

export default function SetupPage() {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [numbers, setNumbers] = useState<PhoneNumber[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedVoice, setSelectedVoice] = useState("");
  const [selectedNumber, setSelectedNumber] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [setupResult, setSetupResult] = useState<Record<string, unknown> | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetchRinggData();
    setWebhookUrl(window.location.origin);
  }, []);

  async function fetchRinggData() {
    try {
      const res = await fetch("/api/setup");
      if (!res.ok) throw new Error("Failed to fetch Ringg data");
      const data = await res.json();
      setVoices(Array.isArray(data.voices) ? data.voices : []);
      setNumbers(Array.isArray(data.numbers) ? data.numbers : []);
      setAgents(Array.isArray(data.agents) ? data.agents : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to connect to Ringg AI");
    } finally {
      setLoading(false);
    }
  }

  async function runAction(action: string) {
    setRunning(true);
    setError("");
    setSetupResult(null);

    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          voiceId: selectedVoice,
          numberId: selectedNumber,
          webhookBaseUrl: webhookUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      setSetupResult(data);
      fetchRinggData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setRunning(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="size-6 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Connecting to Ringg AI...</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Ringg AI Setup</h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure your voice agents for outbound follow-up calls and inbound patient line.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-start gap-3">
          <AlertCircle className="size-5 text-red-600 shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {setupResult && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4 flex items-start gap-3">
          <CheckCircle className="size-5 text-green-600 shrink-0 mt-0.5" />
          <pre className="text-sm text-green-800 whitespace-pre-wrap">
            {JSON.stringify(setupResult, null, 2)}
          </pre>
        </div>
      )}

      {/* Existing Agents */}
      {agents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Existing Agents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border"
                >
                  <div>
                    <p className="font-medium text-sm">{agent.agent_name}</p>
                    <p className="text-xs text-gray-500 font-mono">{agent.id}</p>
                  </div>
                  <Badge variant="secondary">{agent.agent_type}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Create New Agents</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Voice</Label>
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value="">Select a voice...</option>
              {voices.map((v) => (
                <option key={v.voice_id} value={v.voice_id}>
                  {v.name} ({v.language})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Inbound Number</Label>
            <select
              value={selectedNumber}
              onChange={(e) => setSelectedNumber(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value="">Select a number...</option>
              {numbers.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.number} {n.is_inbound_enabled ? "(inbound enabled)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Webhook Base URL</Label>
            <Input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-domain.com"
            />
            <p className="text-xs text-gray-500">
              Use your ngrok URL or deployed domain. Ringg will call {webhookUrl}/api/webhooks/call-complete
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <Button
              onClick={() => runAction("full_setup")}
              disabled={running || !selectedVoice || !webhookUrl}
            >
              {running ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              Full Setup (Create Both Agents)
            </Button>

            <Button
              variant="outline"
              onClick={() => runAction("create_outbound_agent")}
              disabled={running || !selectedVoice}
            >
              Create Outbound Only
            </Button>

            <Button
              variant="outline"
              onClick={() => runAction("create_inbound_agent")}
              disabled={running || !selectedVoice}
            >
              Create Inbound Only
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Manual Config */}
      <Card>
        <CardHeader>
          <CardTitle>Environment Variables</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-3">
            After creating agents, copy the IDs to your <code className="bg-gray-100 px-1 rounded">.env</code> file:
          </p>
          <pre className="text-xs bg-gray-50 p-4 rounded-lg overflow-x-auto">
{`RINGG_API_KEY="your-api-key"
RINGG_BASE_URL="https://prod-api.ringg.ai/ca/api/v0"
RINGG_OUTBOUND_AGENT_ID="paste-outbound-agent-id"
RINGG_INBOUND_AGENT_ID="paste-inbound-agent-id"
RINGG_FROM_NUMBER_ID="paste-number-id"
ANTHROPIC_API_KEY="your-anthropic-key"
NEXT_PUBLIC_APP_URL="${webhookUrl || "https://your-domain.com"}"
WEBHOOK_SECRET="any-random-string"`}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
