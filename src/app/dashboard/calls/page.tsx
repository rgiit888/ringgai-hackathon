"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  Loader2,
  CheckCircle,
  Clock,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";

interface FollowUpCall {
  id: string;
  patientId: string;
  ringgCallId: string | null;
  status: string;
  transcript: string | null;
  summary: string | null;
  nextSteps: string | null;
  duration: number | null;
  scheduledFor: string;
  completedAt: string | null;
  patient: { id: string; name: string; phone: string };
  signals: Array<{
    id: string;
    type: string;
    status: string;
    evidenceQuote: string;
    medicationName: string | null;
  }>;
}

interface InboundCall {
  id: string;
  patientId: string | null;
  ringgCallId: string | null;
  fromNumber: string;
  transcript: string | null;
  intent: string | null;
  resolution: string;
  createdAt: string;
  patient: { id: string; name: string } | null;
}

export default function CallsPage() {
  const [followUpCalls, setFollowUpCalls] = useState<FollowUpCall[]>([]);
  const [inboundCalls, setInboundCalls] = useState<InboundCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [triggerResult, setTriggerResult] = useState("");

  useEffect(() => {
    fetchCalls();
  }, []);

  async function fetchCalls() {
    try {
      const [followRes, inboundRes] = await Promise.all([
        fetch("/api/calls"),
        fetch("/api/calls/inbound"),
      ]);
      if (followRes.ok) setFollowUpCalls(await followRes.json());
      if (inboundRes.ok) setInboundCalls(await inboundRes.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function syncCalls() {
    setSyncing(true);
    try {
      const res = await fetch("/api/calls/sync", { method: "POST" });
      const data = await res.json();
      if (data.synced > 0) {
        setTriggerResult(`Synced ${data.synced} call(s) with transcripts`);
      } else {
        setTriggerResult(data.message || "All calls already synced");
      }
      fetchCalls();
    } catch {
      setTriggerResult("Failed to sync");
    } finally {
      setSyncing(false);
      setTimeout(() => setTriggerResult(""), 5000);
    }
  }

  async function triggerCalls() {
    setTriggering(true);
    setTriggerResult("");
    try {
      const res = await fetch("/api/calls/trigger", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.triggered > 0) {
        setTriggerResult(`${data.triggered} call(s) triggered successfully`);
      } else {
        setTriggerResult(data.message || "No pending calls to trigger");
      }
      setTimeout(fetchCalls, 3000);
    } catch {
      setTriggerResult("Failed to trigger calls");
    } finally {
      setTriggering(false);
      setTimeout(() => setTriggerResult(""), 5000);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="size-5 animate-spin text-gray-400 mr-2" />
        <span className="text-gray-500">Loading calls...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calls</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Follow-up and inbound call history
          </p>
        </div>
        <div className="flex items-center gap-2">
          {triggerResult && (
            <span className="text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full flex items-center gap-1">
              <CheckCircle className="size-3" />
              {triggerResult}
            </span>
          )}
          <Button
            onClick={syncCalls}
            disabled={syncing}
            variant="outline"
            className="shadow-sm"
          >
            {syncing ? (
              <Loader2 className="size-4 animate-spin mr-1.5" />
            ) : (
              <MessageSquare className="size-4 mr-1.5" />
            )}
            {syncing ? "Syncing..." : "Sync Transcripts"}
          </Button>
          <Button
            onClick={triggerCalls}
            disabled={triggering}
            className="bg-green-600 hover:bg-green-700 shadow-sm"
          >
            {triggering ? (
              <Loader2 className="size-4 animate-spin mr-1.5" />
            ) : (
              <Phone className="size-4 mr-1.5" />
            )}
            {triggering ? "Calling..." : "Trigger Follow-ups"}
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-gray-900">{followUpCalls.length}</p>
          <p className="text-xs text-gray-500 mt-0.5">Outbound Calls</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-gray-900">{inboundCalls.length}</p>
          <p className="text-xs text-gray-500 mt-0.5">Inbound Calls</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-gray-900">
            {followUpCalls.filter((c) => c.status === "completed").length}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">Completed</p>
        </div>
      </div>

      {/* Outbound Follow-up Calls */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <PhoneOutgoing className="size-4 text-blue-600" />
            Follow-up Calls
          </CardTitle>
        </CardHeader>
        <CardContent>
          {followUpCalls.length === 0 ? (
            <div className="text-center py-10">
              <PhoneOutgoing className="size-12 text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-500 font-medium">No follow-up calls yet</p>
              <p className="text-xs text-gray-400 mt-1">
                Add a prescription to a patient, then trigger follow-up calls
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {followUpCalls.map((call) => {
                const nextSteps: string[] = call.nextSteps
                  ? (() => { try { return JSON.parse(call.nextSteps); } catch { return []; } })()
                  : [];

                return (
                  <div
                    key={call.id}
                    className="rounded-xl border border-gray-100 p-4 hover:border-gray-200 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                          <PhoneOutgoing className="size-4 text-blue-600" />
                        </div>
                        <div>
                          <Link
                            href={`/dashboard/patients/${call.patientId}`}
                            className="font-medium text-sm text-gray-900 hover:text-green-700 transition-colors"
                          >
                            {call.patient.name}
                          </Link>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Clock className="size-3 text-gray-400" />
                            <span className="text-xs text-gray-500">
                              {new Date(call.scheduledFor).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}
                            </span>
                            {call.duration && (
                              <span className="text-xs text-gray-400">
                                · {Math.floor(call.duration / 60)}:{String(call.duration % 60).padStart(2, "0")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {call.transcript && (
                          <MessageSquare className="size-3.5 text-gray-400" />
                        )}
                        <StatusBadge status={call.status} />
                      </div>
                    </div>

                    {call.summary && (
                      <div className="mt-3 pl-12">
                        <p className="text-xs text-gray-700 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 leading-relaxed">
                          <span className="font-semibold text-blue-800">Summary: </span>
                          {call.summary}
                        </p>
                      </div>
                    )}

                    {nextSteps.length > 0 && (
                      <div className="mt-2 pl-12">
                        <div className="text-xs bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                          <span className="font-semibold text-amber-800">Next steps: </span>
                          <span className="text-amber-900">{nextSteps.join(" · ")}</span>
                        </div>
                      </div>
                    )}

                    {call.signals.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5 pl-12">
                        {call.signals.map((s) => (
                          <Badge
                            key={s.id}
                            variant="outline"
                            className={`text-[10px] ${
                              s.status === "alert"
                                ? "border-red-200 text-red-700 bg-red-50"
                                : s.status === "watch"
                                ? "border-yellow-200 text-yellow-700 bg-yellow-50"
                                : "border-green-200 text-green-700 bg-green-50"
                            }`}
                          >
                            {s.type}{s.medicationName ? `: ${s.medicationName}` : ""}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Inbound Calls */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <PhoneIncoming className="size-4 text-purple-600" />
            Inbound Calls
          </CardTitle>
        </CardHeader>
        <CardContent>
          {inboundCalls.length === 0 ? (
            <div className="text-center py-10">
              <PhoneIncoming className="size-12 text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-500 font-medium">No inbound calls yet</p>
              <p className="text-xs text-gray-400 mt-1">
                Patients can call the Saathi line for medication info or appointments
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {inboundCalls.map((call) => (
                <div
                  key={call.id}
                  className="rounded-xl border border-gray-100 p-4 hover:border-gray-200 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-full bg-purple-50 flex items-center justify-center shrink-0">
                        <PhoneIncoming className="size-4 text-purple-600" />
                      </div>
                      <div>
                        <span className="font-medium text-sm text-gray-900">
                          {call.patient?.name || call.fromNumber}
                        </span>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {new Date(call.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {call.intent && (
                        <Badge variant="outline" className="text-[10px]">
                          {call.intent}
                        </Badge>
                      )}
                      <Badge
                        className={`text-[10px] ${
                          call.resolution === "resolved"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {call.resolution}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, string> = {
    pending: "bg-gray-100 text-gray-700",
    initiated: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
    no_answer: "bg-yellow-100 text-yellow-700",
  };

  return (
    <Badge className={`text-[10px] ${config[status] || "bg-gray-100 text-gray-700"}`}>
      {status}
    </Badge>
  );
}
