"use client";

import { Button } from "@/components/ui/button";
import { Phone, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { useState } from "react";

export function SendFollowUpButton({ patientId }: { patientId: string }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleSend() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/calls/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId }),
      });
      const data = await res.json();
      if (data.triggered > 0) {
        setResult({ ok: true, msg: "Call initiated!" });
      } else {
        setResult({ ok: false, msg: data.message || "No pending calls for this patient" });
      }
    } catch {
      setResult({ ok: false, msg: "Failed to send" });
    } finally {
      setLoading(false);
      setTimeout(() => setResult(null), 5000);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {result && (
        <span
          className={`text-xs px-2.5 py-1 rounded-full flex items-center gap-1 animate-in fade-in ${
            result.ok
              ? "text-green-700 bg-green-50"
              : "text-amber-700 bg-amber-50"
          }`}
        >
          {result.ok ? <CheckCircle className="size-3" /> : <AlertCircle className="size-3" />}
          {result.msg}
        </span>
      )}
      <Button
        onClick={handleSend}
        disabled={loading}
        size="sm"
        className="bg-green-600 hover:bg-green-700"
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin mr-1.5" />
        ) : (
          <Phone className="size-4 mr-1.5" />
        )}
        {loading ? "Calling..." : "Call Now"}
      </Button>
    </div>
  );
}
