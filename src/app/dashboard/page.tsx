export const dynamic = "force-dynamic";

import Link from "next/link";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Pill, Phone, Clock } from "lucide-react";
import { TriggerCallButton } from "./trigger-call-button";

export default async function DashboardPage() {
  const [patients, alerts, prescriptionCount, callsThisWeek] =
    await Promise.all([
      db.patient.findMany({
        include: {
          followUpCalls: {
            orderBy: { scheduledFor: "desc" },
            take: 1,
            include: { signals: true },
          },
          prescriptions: {
            where: {
              medications: { some: {} },
            },
          },
          alerts: {
            where: { acknowledgedAt: null },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.alert.count({
        where: { acknowledgedAt: null },
      }),
      db.prescription.count({
        where: {
          medications: { some: {} },
        },
      }),
      db.followUpCall.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

  const pendingFollowUps = await db.followUpCall.count({
    where: { status: "pending" },
  });

  function getAdherenceStatus(
    patient: (typeof patients)[0]
  ): "ok" | "watch" | "alert" {
    const unacknowledgedAlerts = patient.alerts.length;
    if (unacknowledgedAlerts > 0) return "alert";

    const lastCall = patient.followUpCalls[0];
    if (!lastCall) return "ok";

    const hasAlertSignals = lastCall.signals.some(
      (s) => s.status === "alert"
    );
    if (hasAlertSignals) return "alert";

    const hasWatchSignals = lastCall.signals.some(
      (s) => s.status === "watch"
    );
    if (hasWatchSignals) return "watch";

    return "ok";
  }

  return (
    <div className="space-y-6">
      {/* Alert banner */}
      {alerts > 0 && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-full bg-red-100 flex items-center justify-center">
              <span className="text-red-600 font-bold text-sm">{alerts}</span>
            </div>
            <p className="text-sm font-medium text-red-800">
              {alerts} unacknowledged alert{alerts > 1 ? "s" : ""} requiring
              attention
            </p>
          </div>
          <Link
            href="/dashboard/alerts"
            className="text-sm font-medium text-red-700 hover:text-red-900 underline"
          >
            View Alerts
          </Link>
        </div>
      )}

      {/* Header with action */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <TriggerCallButton />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="size-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Users className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Patients</p>
              <p className="text-2xl font-bold">{patients.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="size-10 rounded-lg bg-green-50 flex items-center justify-center">
              <Pill className="size-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active Prescriptions</p>
              <p className="text-2xl font-bold">{prescriptionCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="size-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <Phone className="size-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Calls This Week</p>
              <p className="text-2xl font-bold">{callsThisWeek}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="size-10 rounded-lg bg-orange-50 flex items-center justify-center">
              <Clock className="size-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Pending Follow-ups</p>
              <p className="text-2xl font-bold">{pendingFollowUps}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Patient list */}
      <Card>
        <CardHeader>
          <CardTitle>Patients</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    Name
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    Phone
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    Language
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    Last Call
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {patients.map((patient) => {
                  const status = getAdherenceStatus(patient);
                  const lastCall = patient.followUpCalls[0];
                  return (
                    <tr
                      key={patient.id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="py-3 px-4">
                        <Link
                          href={`/dashboard/patients/${patient.id}`}
                          className="font-medium text-gray-900 hover:text-green-700"
                        >
                          {patient.name}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {patient.phone}
                      </td>
                      <td className="py-3 px-4 text-gray-600 capitalize">
                        {patient.language}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {lastCall
                          ? new Date(
                              lastCall.scheduledFor
                            ).toLocaleDateString()
                          : "No calls yet"}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            status === "ok"
                              ? "default"
                              : status === "watch"
                              ? "secondary"
                              : "destructive"
                          }
                          className={
                            status === "ok"
                              ? "bg-green-100 text-green-800 hover:bg-green-100"
                              : status === "watch"
                              ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                              : ""
                          }
                        >
                          {status === "ok"
                            ? "OK"
                            : status === "watch"
                            ? "Watch"
                            : "Alert"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Link
                          href={`/dashboard/prescriptions/new?patientId=${patient.id}`}
                        >
                          <Button variant="outline" size="sm">
                            Add Prescription
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {patients.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-gray-500"
                    >
                      No patients registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
