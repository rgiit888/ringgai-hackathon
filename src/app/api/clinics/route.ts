import { db } from "@/lib/db";

export async function GET() {
  try {
    const clinics = await db.clinic.findMany({
      include: { doctors: true },
    });
    return Response.json(clinics);
  } catch (e) {
    const err = e as Error;
    return Response.json({ error: err.message, name: err.name, stack: err.stack?.slice(0, 500) }, { status: 500 });
  }
}
