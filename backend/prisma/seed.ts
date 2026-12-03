import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const categories = [
    ["Cereals", "እህል"], ["Pulses", "ጥራጥሬ"], ["Vegetables", "አትክልት"], ["Fruits", "ፍራፍሬ"],
    ["Coffee & Spices", "ቡና እና ቅመማ ቅመም"], ["Oilseeds", "ቅባት እህሎች"], ["Livestock Products", "የእንስሳት ምርቶች"],
  ];
  for (const [nameEn, nameAm] of categories) {
    await prisma.productCategory.upsert({ where: { nameEn }, update: {}, create: { nameEn, nameAm } });
  }
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    await prisma.user.upsert({
      where: { email }, update: {},
      create: { email, fullName: "System Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log("Admin ensured:", email);
  }
}
main().finally(() => prisma.$disconnect());
