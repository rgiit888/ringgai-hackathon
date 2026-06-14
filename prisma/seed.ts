import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.clinic.findFirst();
  if (existing) {
    console.log("Seed data already exists, skipping.");
    return;
  }

  const clinic = await prisma.clinic.create({
    data: {
      name: "Sunrise Clinic",
      phone: "+919800000000",
      timezone: "Asia/Kolkata",
    },
  });

  await prisma.doctor.create({
    data: {
      name: "Dr. Mehta",
      phone: "+919800000001",
      clinicId: clinic.id,
    },
  });

  console.log("Seeded clinic and doctor.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
