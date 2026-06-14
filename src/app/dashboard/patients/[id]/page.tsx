export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Pill,
  Phone as PhoneIcon,
  Calendar,
  AlertTriangle,
  Clock,
  User,
  MessageSquare,
} from "lucide-react";
import { SendFollowUpButton } from "./send-followup-button";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const patient = await db.patient.findUnique({
    where: { id },
    include: {
      prescriptions: {
        include: { medications: true, doctor: true },
        orderBy: { createdAt: "desc" },
      },
      followUpCalls: {
        include: { signals: true },
        orderBy: { scheduledFor: "desc" },
      },
      appointments: {
        orderBy: { slot: "desc" },
      },
      alerts: {
        where: { acknowledgedAt: null },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!patient) {
    notFound();
  }

  const currentPrescription = patient.prescriptions[0];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back link + Header */}
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4 transition-colors"
        >
          <ArrowLeft className="size-4" />
          Back to Dashboard
        </Link>

        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-full bg-green-100 flex items-center justify-center">
              <span className="text-xl font-bold text-green-700">
                {patient.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <PhoneIcon className="size-3.5" />
                  {patient.phone}
                </span>
                <span>·</span>
                <span>{patient.language}</span>
                <span>·</span>
                <span>Since {new Date(patient.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
              </div>
            </div>
          </div>
          <SendFollowUpButton patientId={patient.id} />
        </div>
      </div>

      {/* Alerts */}
      {patient.alerts.length > 0 && (
        <Card className="border-red-200 bg-red-50 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="size-5 text-red-600 mt-0.5 shrink-0" />
              <div className="space-y-2">
                <p className="text-sm font-semibold text-red-800">
                  {patient.alerts.length} Active Alert{patient.alerts.length > 1 ? "s" : ""}
                </p>
                {patient.alerts.map((alert) => (
                  <div key={alert.id} className="text-sm text-red-700 flex items-start gap-2">
                    <Badge variant="destructive" className="text-[10px] shrink-0 mt-0.5">
                      {alert.severity}
                    </Badge>
                    <span>{alert.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="flex gap-2">
        <Link href={`/dashboard/prescriptions/new?patientId=${patient.id}`}>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Pill className="size-4" />
            Add Prescription
          </Button>
        </Link>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Prescription + Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Current Prescription */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Pill className="size-4 text-green-600" />
                  Current Prescription
                </CardTitle>
                {currentPrescription?.doctor && (
                  <span className="text-xs text-gray-500">
                    {currentPrescription.doctor.name} ·{" "}
                    {new Date(currentPrescription.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {currentPrescription ? (
                <div className="space-y-2.5">
                  {currentPrescription.notes && (
                    <p className="text-sm text-gray-600 italic bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                      Note: {currentPrescription.notes}
                    </p>
                  )}
                  {currentPrescription.medications.map((med) => (
                    <div
                      key={med.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100"
                    >
                      <div className="size-8 rounded-lg bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                        <Pill className="size-4 text-green-700" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm">{med.name}</p>
                        <p className="text-sm text-gray-600 mt-0.5">
                          {med.dose} · {med.frequency}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-[10px] font-normal">
                            {med.durationDays} days
                          </Badge>
                          <Badge variant="outline" className="text-[10px] font-normal">
                            {med.foodInstruction}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                  {currentPrescription.medications.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">
                      No medications listed.
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Pill className="size-10 text-gray-200 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No prescription on record</p>
                  <Link href={`/dashboard/prescriptions/new?patientId=${patient.id}`}>
                    <Button variant="outline" size="sm" className="mt-3">
                      Add Prescription
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Call History */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <PhoneIcon className="size-4 text-purple-600" />
                Call History ({patient.followUpCalls.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {patient.followUpCalls.length === 0 ? (
                <div className="text-center py-8">
                  <PhoneIcon className="size-10 text-gray-200 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No calls yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {patient.followUpCalls.map((call) => {
                    const nextSteps: string[] = call.nextSteps
                      ? (() => { try { return JSON.parse(call.nextSteps); } catch { return []; } })()
                      : [];

                    return (
                      <div
                        key={call.id}
                        className="rounded-lg border border-gray-100 p-3 hover:border-gray-200 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Clock className="size-3.5 text-gray-400" />
                            <span className="text-sm font-medium text-gray-700">
                              {new Date(call.scheduledFor).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}{" "}
                              {new Date(call.scheduledFor).toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <StatusBadge status={call.status} />
                          </div>
                          {call.duration && (
                            <span className="text-xs text-gray-500">
                              {Math.floor(call.duration / 60)}:{String(call.duration % 60).padStart(2, "0")}
                            </span>
                          )}
                        </div>

                        {call.summary && (
                          <div className="mt-2.5 pl-5">
                            <div className="rounded-lg bg-blue-50 border border-blue-100 p-2.5">
                              <p className="text-xs font-semibold text-blue-800 mb-1 flex items-center gap-1.5">
                                <MessageSquare className="size-3" />
                                Summary
                              </p>
                              <p className="text-xs text-blue-900 leading-relaxed">{call.summary}</p>
                            </div>
                          </div>
                        )}

                        {nextSteps.length > 0 && (
                          <div className="mt-2 pl-5">
                            <div className="rounded-lg bg-amber-50 border border-amber-100 p-2.5">
                              <p className="text-xs font-semibold text-amber-800 mb-1">Next Steps</p>
                              <ul className="space-y-0.5">
                                {nextSteps.map((step: string, i: number) => (
                                  <li key={i} className="text-xs text-amber-900 flex items-start gap-1.5">
                                    <span className="text-amber-500 mt-0.5">&#8226;</span>
                                    {step}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        {call.signals.length > 0 && (
                          <div className="mt-2.5 pl-5 space-y-1.5">
                            {call.signals.map((signal) => (
                              <div key={signal.id} className="flex items-start gap-2">
                                <SignalBadge type={signal.type} status={signal.status} />
                                {signal.medicationName && (
                                  <span className="text-xs font-medium text-gray-600">
                                    {signal.medicationName}:
                                  </span>
                                )}
                                <span className="text-xs text-gray-500 italic">
                                  &ldquo;{signal.evidenceQuote}&rdquo;
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {call.transcript && (
                          <details className="mt-2 pl-5">
                            <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
                              View transcript
                            </summary>
                            <pre className="mt-2 text-xs text-gray-600 bg-gray-50 rounded-lg p-3 whitespace-pre-wrap max-h-40 overflow-y-auto">
                              {call.transcript}
                            </pre>
                          </details>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Appointments + Quick Info */}
        <div className="space-y-6">
          {/* Patient Info Card */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="size-4 text-blue-600" />
                Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Phone</span>
                <span className="font-medium">{patient.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Language</span>
                <span className="font-medium">{patient.language}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Registered</span>
                <span className="font-medium">
                  {new Date(patient.createdAt).toLocaleDateString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Calls</span>
                <span className="font-medium">{patient.followUpCalls.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Prescriptions</span>
                <span className="font-medium">{patient.prescriptions.length}</span>
              </div>
            </CardContent>
          </Card>

          {/* Appointments */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar className="size-4 text-orange-600" />
                Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              {patient.appointments.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No appointments scheduled
                </p>
              ) : (
                <div className="space-y-2.5">
                  {patient.appointments.slice(0, 5).map((appt) => (
                    <div
                      key={appt.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-100"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(appt.slot).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                          {" "}
                          {new Date(appt.slot).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        {appt.notes && (
                          <p className="text-xs text-gray-500 mt-0.5">{appt.notes}</p>
                        )}
                      </div>
                      <Badge
                        className={`text-[10px] ${
                          appt.status === "booked"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {appt.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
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

function SignalBadge({ type, status }: { type: string; status: string }) {
  const statusColor =
    status === "alert"
      ? "bg-red-100 text-red-700 border-red-200"
      : status === "watch"
      ? "bg-yellow-100 text-yellow-700 border-yellow-200"
      : "bg-green-100 text-green-700 border-green-200";

  return (
    <Badge variant="outline" className={`text-[10px] shrink-0 ${statusColor}`}>
      {type}
    </Badge>
  );
}
