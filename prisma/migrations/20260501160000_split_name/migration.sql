-- Add firstName / lastName columns. Backfill from fullName by splitting on the
-- first space — Mongolian names follow "<patronymic-or-surname> <given>" so the
-- text BEFORE the first space becomes lastName, AFTER becomes firstName.
ALTER TABLE "User" ADD COLUMN "firstName" TEXT;
ALTER TABLE "User" ADD COLUMN "lastName"  TEXT;

UPDATE "User"
SET
  "lastName" = CASE
    WHEN "fullName" LIKE '% %'
      THEN SUBSTRING("fullName" FROM 1 FOR POSITION(' ' IN "fullName") - 1)
    ELSE NULL
  END,
  "firstName" = CASE
    WHEN "fullName" LIKE '% %'
      THEN TRIM(SUBSTRING("fullName" FROM POSITION(' ' IN "fullName") + 1))
    ELSE "fullName"
  END;
