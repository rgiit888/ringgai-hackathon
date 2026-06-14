import { db } from "@/lib/db";

export async function GET() {
  try {
    const clinics = await db.clinic.findMany({
      include: { doctors: true },
    });
    return Response.json(clinics);
  } catch (e) {
    const err = e as Error;
    return Response.json({
      error: err.message,
      name: err.name,
      dbUrl: process.env.DATABASE_URL ? `set (${process.env.DATABASE_URL.slice(0, 30)}...)` : "NOT SET",
    }, { status: 500 });
  }
}
