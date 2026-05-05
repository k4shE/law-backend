-- Drop the FK so the column can be repurposed.
ALTER TABLE "Attachment" DROP CONSTRAINT IF EXISTS "Attachment_inspectionId_fkey";

-- Rename inspectionId → entityId (data preserved).
ALTER TABLE "Attachment" RENAME COLUMN "inspectionId" TO "entityId";

-- New entityType column. Backfill existing rows as "inspection" since that
-- was the only thing they could have been linked to.
ALTER TABLE "Attachment" ADD COLUMN "entityType" TEXT NOT NULL DEFAULT 'inspection';
ALTER TABLE "Attachment" ALTER COLUMN "entityType" DROP DEFAULT;

CREATE INDEX "Attachment_entityId_entityType_idx" ON "Attachment"("entityId", "entityType");
