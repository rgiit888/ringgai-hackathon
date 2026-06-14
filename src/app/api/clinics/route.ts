import { db } from "@/lib/db";

export async function GET() {
  const clinics = await db.clinic.findMany({
    include: { doctors: true },
  });
  return Response.json(clinics);
}
