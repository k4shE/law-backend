-- Add the new audit-log module + grant it to sysadmin (idempotent).
INSERT INTO "Module" ("code", "label", "sortOrder")
VALUES ('audit-log', 'Үйл ажиллагааны түүх', 7)
ON CONFLICT ("code") DO NOTHING;

-- Bump sort order on system-settings so it stays last.
UPDATE "Module" SET "sortOrder" = 8 WHERE "code" = 'system-settings';

INSERT INTO "RoleModule" ("roleCode", "moduleCode")
VALUES ('sysadmin', 'audit-log')
ON CONFLICT DO NOTHING;
