export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
    <div className="space-y-6">
      {/* Unacknowledged alerts */}
      {patient.alerts.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="size-6 rounded-full bg-red-200 flex items-center justify-center mt-0.5">
                <span className="text-red-700 text-xs font-bold">
                  {patient.alerts.length}
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-red-800">
                  Unacknowledged Alerts
                </p>
                {patient.alerts.map((alert) => (
                  <div key={alert.id} className="text-sm text-red-700">
                    <Badge
                      variant="destructive"
                      className="mr-2 text-xs"
                    >
                      {alert.severity}
                    </Badge>
                    {alert.message}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {patient.phone} &middot; {patient.language}
          </p>
        </div>
        <SendFollowUpButton patientId={patient.id} />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="calls">Calls</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Patient Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Name</p>
                  <p className="font-medium">{patient.name}</p>
                </div>
                <div>
                  <p className="text-gray-500">Phone</p>
                  <p className="font-medium">{patient.phone}</p>
                </div>
                <div>
                  <p className="text-gray-500">Language</p>
                  <p className="font-medium capitalize">{patient.language}</p>
                </div>
                <div>
                  <p className="text-gray-500">Registered</p>
                  <p className="font-medium">
                    {new Date(patient.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {currentPrescription ? (
            <Card>
              <CardHeader>
                <CardTitle>Current Prescription</CardTitle>
                <p className="text-sm text-gray-500">
                  Prescribed on{" "}
                  {new Date(currentPrescription.createdAt).toLocaleDateString()}
                  {currentPrescription.doctor &&
                    ` by Dr. ${currentPrescription.doctor.name}`}
                </p>
              </CardHeader>
              <CardContent>
                {currentPrescription.notes && (
                  <p className="text-sm text-gray-600 mb-4 italic">
                    {currentPrescription.notes}
                  </p>
                )}
                <div className="space-y-3">
                  {currentPrescription.medications.map((med) => (
                    <div
                      key={med.id}
                      className="flex items-start gap-4 p-3 rounded-lg bg-gray-50 border border-gray-100"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{med.name}</p>
                        <p className="text-sm text-gray-600">
                          {med.dose} &middot; {med.frequency}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {med.durationDays} days &middot; {med.foodInstruction}
                        </p>
                      </div>
                    </div>
                  ))}
                  {currentPrescription.medications.length === 0 && (
                    <p className="text-sm text-gray-500">
                      No medications listed.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No prescription on record.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Calls Tab */}
        <TabsContent value="calls" className="space-y-4">
          {patient.followUpCalls.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No follow-up calls yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {patient.followUpCalls.map((call) => (
                <Card key={call.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <p className="text-sm font-medium">
                          {new Date(call.scheduledFor).toLocaleDateString()}{" "}
                          {new Date(call.scheduledFor).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        <Badge
                          variant={
                            call.status === "completed"
                              ? "default"
                              : call.status === "scheduled"
                              ? "secondary"
                              : "destructive"
                          }
                          className={
                            call.status === "completed"
                              ? "bg-green-100 text-green-800 hover:bg-green-100"
                              : ""
                          }
                        >
                          {call.status}
                        </Badge>
                      </div>
                      {call.duration && (
                        <span className="text-xs text-gray-500">
                          {Math.floor(call.duration / 60)}m{" "}
                          {call.duration % 60}s
                        </span>
                      )}
                    </div>

                    {/* Signals */}
                    {call.signals.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <Separator />
                        <p className="text-xs font-medium text-gray-500 pt-2">
                          Signals
                        </p>
                        {call.signals.map((signal) => (
                          <div
                            key={signal.id}
                            className="flex items-start gap-2 text-sm"
                          >
                            <Badge
                              variant={
                                signal.status === "alert"
                                  ? "destructive"
                                  : signal.status === "watch"
                                  ? "secondary"
                                  : "default"
                              }
                              className={`text-xs ${
                                signal.status === "watch"
                                  ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                                  : signal.status === "ok"
                                  ? "bg-green-100 text-green-800 hover:bg-green-100"
                                  : ""
                              }`}
                            >
                              {signal.type}
                            </Badge>
                            <span className="text-gray-600 italic text-xs">
                              &ldquo;{signal.evidenceQuote}&rdquo;
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Appointments Tab */}
        <TabsContent value="appointments" className="space-y-4">
          {patient.appointments.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No appointments scheduled.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {patient.appointments.map((appt) => (
                <Card key={appt.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">
                        {new Date(appt.slot).toLocaleDateString()}{" "}
                        {new Date(appt.slot).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      {appt.notes && (
                        <p className="text-xs text-gray-500 mt-1">
                          {appt.notes}
                        </p>
                      )}
                      {appt.source && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          Source: {appt.source}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        appt.status === "confirmed"
                          ? "default"
                          : appt.status === "cancelled"
                          ? "destructive"
                          : "secondary"
                      }
                      className={
                        appt.status === "confirmed"
                          ? "bg-green-100 text-green-800 hover:bg-green-100"
                          : ""
                      }
                    >
                      {appt.status}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
