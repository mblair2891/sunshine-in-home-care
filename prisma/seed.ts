import "../lib/load-env";
import { prisma } from "../lib/db";
import { seedDatabase } from "../lib/seed";

seedDatabase()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  });
