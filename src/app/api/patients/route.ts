import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const patients = await db.patient.findMany({
    include: {
      prescriptions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { medications: true },
      },
      followUpCalls: {
        include: {
          signals: true,
        },
      },
      _count: {
        select: {
          prescriptions: true,
          followUpCalls: true,
          alerts: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Transform to include signal count per patient
  const result = patients.map((patient) => {
    const signalCount = patient.followUpCalls.reduce(
      (sum, call) => sum + call.signals.length,
      0
    );
    const { followUpCalls, ...rest } = patient;
    return {
      ...rest,
      latestPrescription: patient.prescriptions[0] ?? null,
      signalCount,
    };
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, phone, language, clinicId } = body;

  // Validate required fields
  if (!name || !phone || !clinicId) {
    return NextResponse.json(
      { error: "name, phone, and clinicId are required" },
      { status: 400 }
    );
  }

  // Validate phone format: must start with +91 and have 10 digits after
  const phoneRegex = /^\+91\d{10}$/;
  if (!phoneRegex.test(phone)) {
    return NextResponse.json(
      { error: "Phone must start with +91 followed by 10 digits" },
      { status: 400 }
    );
  }

  try {
    const patient = await db.patient.create({
      data: {
        name,
        phone,
        language: language || "English",
        consentGivenAt: new Date(),
        clinic: { connect: { id: clinicId } },
      },
    });

    return NextResponse.json(patient, { status: 201 });
  } catch (error: unknown) {
    // Handle unique constraint violation (phone already exists)
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A patient with this phone number already exists" },
        { status: 409 }
      );
    }
    throw error;
  }
}
