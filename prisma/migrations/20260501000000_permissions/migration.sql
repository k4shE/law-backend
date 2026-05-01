-- CreateTable
CREATE TABLE "Role" (
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Module" (
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Module_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "RoleModule" (
    "roleCode" TEXT NOT NULL,
    "moduleCode" TEXT NOT NULL,

    CONSTRAINT "RoleModule_pkey" PRIMARY KEY ("roleCode", "moduleCode")
);

-- AddForeignKey
ALTER TABLE "RoleModule" ADD CONSTRAINT "RoleModule_roleCode_fkey" FOREIGN KEY ("roleCode") REFERENCES "Role"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoleModule" ADD CONSTRAINT "RoleModule_moduleCode_fkey" FOREIGN KEY ("moduleCode") REFERENCES "Module"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: rename legacy roles
UPDATE "User" SET "role" = 'sysadmin' WHERE "role" = 'admin';
UPDATE "User" SET "role" = 'user'     WHERE "role" = 'viewer';

-- Update default for new users
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'user';

-- Seed Roles
INSERT INTO "Role" ("code", "label", "description", "isSystem", "sortOrder") VALUES
  ('sysadmin',  'Системийн админ',  'Бүх байгууллагын бүх өгөгдлийг бүрэн удирдана', true, 1),
  ('org_admin', 'Админ',            'Өөрийн байгууллагын өгөгдлийг удирдана',         true, 2),
  ('user',      'Хэрэглэгч',        'Өөрийн байгууллагын дотор оруулга, засвар хийнэ', true, 3),
  ('inspector', 'Хяналт шалгагч',   'Бүх байгууллагын өгөгдлийг үзнэ (зөвхөн унших)',  true, 4);

-- Seed Modules
INSERT INTO "Module" ("code", "label", "sortOrder") VALUES
  ('dashboard',       'Дашбоард',           1),
  ('inspection-plan', 'Жилийн төлөвлөгөө',  2),
  ('inspection',      'Хяналт шалгалт',     3),
  ('violation',       'Алдаа, зөрчил',      4),
  ('organization',    'Байгууллага',        5),
  ('user',            'Хэрэглэгч',          6),
  ('system-settings', 'Системийн тохиргоо', 7);

-- Seed default RoleModule matrix
-- sysadmin: all modules
INSERT INTO "RoleModule" ("roleCode", "moduleCode")
  SELECT 'sysadmin', "code" FROM "Module";

-- org_admin: all except system-settings
INSERT INTO "RoleModule" ("roleCode", "moduleCode")
  SELECT 'org_admin', "code" FROM "Module" WHERE "code" <> 'system-settings';

-- user: dashboard, inspection-plan, inspection, violation
INSERT INTO "RoleModule" ("roleCode", "moduleCode") VALUES
  ('user', 'dashboard'),
  ('user', 'inspection-plan'),
  ('user', 'inspection'),
  ('user', 'violation');

-- inspector: dashboard + all data modules (read-only enforced in code)
INSERT INTO "RoleModule" ("roleCode", "moduleCode") VALUES
  ('inspector', 'dashboard'),
  ('inspector', 'inspection-plan'),
  ('inspector', 'inspection'),
  ('inspector', 'violation'),
  ('inspector', 'organization');
