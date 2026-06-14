"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

interface MedicationRow {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  durationDays: string;
  foodInstruction: string;
}

function createEmptyMedication(): MedicationRow {
  return {
    id: crypto.randomUUID(),
    name: "",
    dose: "",
    frequency: "once daily",
    durationDays: "",
    foodInstruction: "after food",
  };
}

export default function NewPrescriptionPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading...</div>}>
      <PrescriptionForm />
    </Suspense>
  );
}

function PrescriptionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patientId = searchParams.get("patientId") || "";

  const [doctorId, setDoctorId] = useState("");
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState<MedicationRow[]>([
    createEmptyMedication(),
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/clinics")
      .then((r) => r.json())
      .then((clinics) => {
        if (clinics[0]?.doctors?.[0]) {
          setDoctorId(clinics[0].doctors[0].id);
        }
      })
      .catch(() => {});
  }, []);

  function addMedication() {
    setMedications([...medications, createEmptyMedication()]);
  }

  function removeMedication(id: string) {
    if (medications.length === 1) return;
    setMedications(medications.filter((m) => m.id !== id));
  }

  function updateMedication(
    id: string,
    field: keyof MedicationRow,
    value: string
  ) {
    setMedications(
      medications.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!patientId) {
      setError("Patient ID is required.");
      return;
    }

    const validMeds = medications.filter((m) => m.name.trim() !== "");
    if (validMeds.length === 0) {
      setError("At least one medication is required.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          doctorId,
          notes: notes || undefined,
          medications: validMeds.map((m) => ({
            name: m.name,
            dose: m.dose,
            frequency: m.frequency,
            durationDays: parseInt(m.durationDays) || 7,
            foodInstruction: m.foodInstruction,
          })),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to create prescription");
      }

      router.push(`/dashboard/patients/${patientId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        New Prescription
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Prescription Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="patientId">Patient ID</Label>
              <Input
                id="patientId"
                value={patientId}
                disabled
                className="bg-gray-50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Any special instructions or notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Medications</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addMedication}
              >
                <Plus className="size-4" data-icon="inline-start" />
                Add Medication
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {medications.map((med, index) => (
              <div
                key={med.id}
                className="relative rounded-lg border border-gray-200 p-4 space-y-4"
              >
                {medications.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMedication(med.id)}
                    className="absolute top-3 right-3 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}

                <p className="text-xs font-medium text-gray-500 uppercase">
                  Medication {index + 1}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input
                      placeholder="e.g. Metformin"
                      value={med.name}
                      onChange={(e) =>
                        updateMedication(med.id, "name", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Dose</Label>
                    <Input
                      placeholder="e.g. 500mg"
                      value={med.dose}
                      onChange={(e) =>
                        updateMedication(med.id, "dose", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Frequency</Label>
                    <Select
                      value={med.frequency}
                      onValueChange={(value) =>
                        updateMedication(med.id, "frequency", value ?? "")
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="once daily">Once daily</SelectItem>
                        <SelectItem value="twice daily">Twice daily</SelectItem>
                        <SelectItem value="three times daily">
                          Three times daily
                        </SelectItem>
                        <SelectItem value="once at night">
                          Once at night
                        </SelectItem>
                        <SelectItem value="as needed">As needed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Duration (days)</Label>
                    <Input
                      type="number"
                      placeholder="7"
                      min="1"
                      value={med.durationDays}
                      onChange={(e) =>
                        updateMedication(med.id, "durationDays", e.target.value)
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Food Instruction</Label>
                    <Select
                      value={med.foodInstruction}
                      onValueChange={(value) =>
                        updateMedication(med.id, "foodInstruction", value ?? "")
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="before food">Before food</SelectItem>
                        <SelectItem value="after food">After food</SelectItem>
                        <SelectItem value="with food">With food</SelectItem>
                        <SelectItem value="empty stomach">
                          Empty stomach
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create Prescription"}
          </Button>
        </div>
      </form>
    </div>
  );
}
