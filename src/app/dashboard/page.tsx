export const dynamic = "force-dynamic";

import Link from "next/link";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Pill,
  Phone,
  Clock,
  AlertTriangle,
  ArrowRight,
  UserPlus,
} from "lucide-react";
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
            where: { medications: { some: {} } },
          },
          alerts: {
            where: { acknowledgedAt: null },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.alert.count({ where: { acknowledgedAt: null } }),
      db.prescription.count({ where: { medications: { some: {} } } }),
      db.followUpCall.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

  const pendingFollowUps = await db.followUpCall.count({
    where: { status: "pending" },
  });

  function getAdherenceStatus(
    patient: (typeof patients)[0]
  ): "ok" | "watch" | "alert" {
    if (patient.alerts.length > 0) return "alert";
    const lastCall = patient.followUpCalls[0];
    if (!lastCall) return "ok";
    if (lastCall.signals.some((s) => s.status === "alert")) return "alert";
    if (lastCall.signals.some((s) => s.status === "watch")) return "watch";
    return "ok";
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Alert banner */}
      {alerts > 0 && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-red-100 flex items-center justify-center">
              <AlertTriangle className="size-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-800">
                {alerts} Alert{alerts > 1 ? "s" : ""} Require Attention
              </p>
              <p className="text-xs text-red-600">
                Patients reported concerning symptoms during follow-up calls
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Monitor patient adherence and manage follow-ups
          </p>
        </div>
        <TriggerCallButton />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          icon={Users}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          label="Patients"
          value={patients.length}
        />
        <StatsCard
          icon={Pill}
          iconBg="bg-green-50"
          iconColor="text-green-600"
          label="Prescriptions"
          value={prescriptionCount}
        />
        <StatsCard
          icon={Phone}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
          label="Calls (7 days)"
          value={callsThisWeek}
        />
        <StatsCard
          icon={Clock}
          iconBg="bg-orange-50"
          iconColor="text-orange-600"
          label="Pending Calls"
          value={pendingFollowUps}
        />
      </div>

      {/* Patient list */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Patients</CardTitle>
            <Link
              href="/onboard"
              className="flex items-center gap-1.5 text-sm text-green-700 hover:text-green-800 font-medium transition-colors"
            >
              <UserPlus className="size-4" />
              Add Patient
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {patients.length === 0 ? (
            <div className="text-center py-12 px-6">
              <Users className="size-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No patients registered yet</p>
              <p className="text-sm text-gray-400 mt-1">
                Patients can register via the QR code or registration link
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {patients.map((patient) => {
                const status = getAdherenceStatus(patient);
                const lastCall = patient.followUpCalls[0];
                const hasPrescription = patient.prescriptions.length > 0;

                return (
                  <Link
                    key={patient.id}
                    href={`/dashboard/patients/${patient.id}`}
                    className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`size-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                          status === "alert"
                            ? "bg-red-100 text-red-700"
                            : status === "watch"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {patient.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {patient.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {patient.phone} · {patient.language}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {!hasPrescription && (
                        <Badge variant="outline" className="text-xs border-amber-200 text-amber-700 bg-amber-50">
                          No Rx
                        </Badge>
                      )}
                      {lastCall && (
                        <span className="text-xs text-gray-400 hidden sm:inline">
                          Last call:{" "}
                          {new Date(lastCall.scheduledFor).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      )}
                      <Badge
                        className={`text-xs ${
                          status === "ok"
                            ? "bg-green-100 text-green-800 hover:bg-green-100"
                            : status === "watch"
                            ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                            : "bg-red-100 text-red-800 hover:bg-red-100"
                        }`}
                      >
                        {status === "ok" ? "OK" : status === "watch" ? "Watch" : "Alert"}
                      </Badge>
                      <ArrowRight className="size-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatsCard({
  icon: Icon,
  iconBg,
  iconColor,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  label: string;
  value: number;
}) {
  return (
    <Card className="shadow-sm">
      <CardContent className="flex items-center gap-3 p-4 md:p-5">
        <div
          className={`size-10 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}
        >
          <Icon className={`size-5 ${iconColor}`} />
        </div>
        <div>
          <p className="text-xs text-gray-500 font-medium">{label}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
