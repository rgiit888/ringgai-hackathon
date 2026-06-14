"use client";

import { Button } from "@/components/ui/button";
import { Phone } from "lucide-react";
import { useState } from "react";

export function TriggerCallButton() {
  const [loading, setLoading] = useState(false);

  async function handleTrigger() {
    setLoading(true);
    try {
      await fetch("/api/calls/trigger", { method: "POST" });
    } catch (error) {
      console.error("Failed to trigger calls:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleTrigger} disabled={loading}>
      <Phone className="size-4" data-icon="inline-start" />
      {loading ? "Triggering..." : "Trigger Follow-up Calls"}
    </Button>
  );
}
