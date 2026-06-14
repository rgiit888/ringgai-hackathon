"use client";

import { Button } from "@/components/ui/button";
import { Phone } from "lucide-react";
import { useState } from "react";

export function SendFollowUpButton({ patientId }: { patientId: string }) {
  const [loading, setLoading] = useState(false);

  async function handleSend() {
    setLoading(true);
    try {
      await fetch("/api/calls/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId }),
      });
    } catch (error) {
      console.error("Failed to trigger follow-up:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleSend} disabled={loading}>
      <Phone className="size-4" data-icon="inline-start" />
      {loading ? "Sending..." : "Send Follow-up Now"}
    </Button>
  );
}
