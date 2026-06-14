"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User } from "lucide-react";

interface Appointment {
  id: string;
  slot: string;
  status: string;
  source: string;
  notes: string | null;
  patient: {
    id: string;
    name: string;
    phone: string;
  };
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/appointments")
      .then((r) => r.json())
      .then((data) => setAppointments(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <span className="text-gray-500">Loading appointments...</span>
      </div>
    );
  }

  const upcoming = appointments.filter(
    (a) => new Date(a.slot) >= new Date() && a.status === "booked"
  );
  const past = appointments.filter(
    (a) => new Date(a.slot) < new Date() || a.status !== "booked"
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        <p className="text-sm text-gray-500 mt-1">
          Upcoming and past patient appointments
        </p>
      </div>

      {appointments.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Calendar className="size-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No appointments yet.</p>
            <p className="text-sm text-gray-400 mt-1">
              Appointments will appear here when patients book via the Saathi call line.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {upcoming.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="size-5 text-green-600" />
                  Upcoming ({upcoming.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcoming.map((apt) => (
                  <AppointmentRow key={apt.id} appointment={apt} />
                ))}
              </CardContent>
            </Card>
          )}

          {past.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-gray-600">Past / Completed</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {past.map((apt) => (
                  <AppointmentRow key={apt.id} appointment={apt} />
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function AppointmentRow({ appointment }: { appointment: Appointment }) {
  const date = new Date(appointment.slot);
  const isPast = date < new Date();

  return (
    <div
      className={`flex items-center justify-between p-4 rounded-lg border ${
        isPast ? "bg-gray-50 opacity-70" : "bg-white"
      }`}
    >
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-center bg-green-50 rounded-lg p-2 min-w-[60px]">
          <span className="text-xs text-green-700 font-medium">
            {date.toLocaleDateString("en-IN", { month: "short" })}
          </span>
          <span className="text-lg font-bold text-green-800">
            {date.getDate()}
          </span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <User className="size-4 text-gray-400" />
            <span className="font-medium text-sm">{appointment.patient.name}</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Clock className="size-3 text-gray-400" />
            <span className="text-xs text-gray-500">
              {date.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            {appointment.notes && (
              <span className="text-xs text-gray-400">— {appointment.notes}</span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge
          variant={appointment.status === "booked" ? "default" : "secondary"}
          className={
            appointment.status === "booked"
              ? "bg-green-100 text-green-700 hover:bg-green-100"
              : ""
          }
        >
          {appointment.status}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {appointment.source}
        </Badge>
      </div>
    </div>
  );
}
