-- CreateTable
CREATE TABLE "ResumePart" (
    "applicationId" TEXT NOT NULL,
    "part" INTEGER NOT NULL,
    "data" TEXT NOT NULL,

    PRIMARY KEY ("applicationId", "part"),
    CONSTRAINT "ResumePart_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "JobApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
