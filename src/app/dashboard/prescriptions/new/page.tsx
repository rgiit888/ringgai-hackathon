"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, ArrowLeft, Loader2, Pill } from "lucide-react";
import Link from "next/link";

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
    durationDays: "30",
    foodInstruction: "after food",
  };
}

export default function NewPrescriptionPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500">
          <Loader2 className="size-5 animate-spin mx-auto" />
        </div>
      }
    >
      <PrescriptionForm />
    </Suspense>
  );
}

function PrescriptionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patientId = searchParams.get("patientId") || "";

  const [patientName, setPatientName] = useState("");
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

    if (patientId) {
      fetch(`/api/patients/${patientId}`)
        .then((r) => r.json())
        .then((p) => setPatientName(p.name || ""))
        .catch(() => {});
    }
  }, [patientId]);

  function addMedication() {
    setMedications([...medications, createEmptyMedication()]);
  }

  function removeMedication(id: string) {
    if (medications.length === 1) return;
    setMedications(medications.filter((m) => m.id !== id));
  }

  function updateMedication(id: string, field: keyof MedicationRow, value: string) {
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
      <Link
        href={patientId ? `/dashboard/patients/${patientId}` : "/dashboard"}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4 transition-colors"
      >
        <ArrowLeft className="size-4" />
        Back
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">New Prescription</h1>
        {patientName && (
          <p className="text-sm text-gray-500 mt-1">
            For <span className="font-medium text-gray-700">{patientName}</span>
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Notes */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Any special instructions or observations... (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="resize-none"
            />
          </CardContent>
        </Card>

        {/* Medications */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Pill className="size-4 text-green-600" />
                Medications
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addMedication}
                className="gap-1.5"
              >
                <Plus className="size-3.5" />
                Add
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {medications.map((med, index) => (
              <div
                key={med.id}
                className="relative rounded-xl border border-gray-200 p-4 space-y-3 bg-gray-50/50"
              >
                {medications.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMedication(med.id)}
                    className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}

                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Medicine {index + 1}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Name</Label>
                    <Input
                      placeholder="e.g. Metformin"
                      value={med.name}
                      onChange={(e) => updateMedication(med.id, "name", e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Dose</Label>
                    <Input
                      placeholder="e.g. 500mg"
                      value={med.dose}
                      onChange={(e) => updateMedication(med.id, "dose", e.target.value)}
                      className="h-9"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Frequency</Label>
                    <select
                      value={med.frequency}
                      onChange={(e) => updateMedication(med.id, "frequency", e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <option value="once daily">Once daily</option>
                      <option value="twice daily">Twice daily</option>
                      <option value="three times daily">Three times daily</option>
                      <option value="once at night">Once at night</option>
                      <option value="as needed">As needed</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Duration (days)</Label>
                    <Input
                      type="number"
                      placeholder="30"
                      min="1"
                      value={med.durationDays}
                      onChange={(e) => updateMedication(med.id, "durationDays", e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Food Instruction</Label>
                    <select
                      value={med.foodInstruction}
                      onChange={(e) => updateMedication(med.id, "foodInstruction", e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <option value="before food">Before food</option>
                      <option value="after food">After food</option>
                      <option value="with food">With food</option>
                      <option value="empty stomach">Empty stomach</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 pb-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="bg-green-600 hover:bg-green-700 min-w-[160px]"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Creating...
              </span>
            ) : (
              "Create Prescription"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
