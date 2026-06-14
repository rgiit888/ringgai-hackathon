"use client";

import { Button } from "@/components/ui/button";
import { Phone, Loader2, CheckCircle } from "lucide-react";
import { useState } from "react";

export function TriggerCallButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleTrigger() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/calls/trigger", { method: "POST" });
      const data = await res.json();
      if (data.triggered > 0) {
        setResult(`${data.triggered} call(s) triggered`);
      } else {
        setResult(data.message || "No pending calls");
      }
    } catch {
      setResult("Failed to trigger");
    } finally {
      setLoading(false);
      setTimeout(() => setResult(null), 4000);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {result && (
        <span className="text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full flex items-center gap-1 animate-in fade-in">
          <CheckCircle className="size-3" />
          {result}
        </span>
      )}
      <Button
        onClick={handleTrigger}
        disabled={loading}
        className="bg-green-600 hover:bg-green-700 shadow-sm"
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin mr-1.5" />
        ) : (
          <Phone className="size-4 mr-1.5" />
        )}
        {loading ? "Calling..." : "Trigger Follow-ups"}
      </Button>
    </div>
  );
}
