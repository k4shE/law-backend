import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  console.log('🌱 Seeding database...');

  // --- Organizations ---
  const orgs = await Promise.all([
    prisma.organization.upsert({ where: { code: 'ХЗДХЯ' }, update: {}, create: { name: 'Хууль зүй дотоод хэргийн яам', code: 'ХЗДХЯ', type: 'Яам', contactEmail: 'info@mojha.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ЦЕГ' },   update: {}, create: { name: 'Цагдаагийн ерөнхий газар', code: 'ЦЕГ', type: 'Агентлаг', contactEmail: 'info@police.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ХХЕГ' },  update: {}, create: { name: 'Хил хамгаалах ерөнхий газар', code: 'ХХЕГ', type: 'Агентлаг', contactEmail: 'info@border.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ШШГЕГ' }, update: {}, create: { name: 'Шүүхийн шийдвэр гүйцэтгэх ерөнхий газар', code: 'ШШГЕГ', type: 'Агентлаг', contactEmail: 'info@shuuh.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'УБЕГ' },  update: {}, create: { name: 'Улсын бүртгэлийн ерөнхий газар', code: 'УБЕГ', type: 'Агентлаг', contactEmail: 'info@burtgel.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ГИХГ' },  update: {}, create: { name: 'Гадаадын иргэн, харьяатын газар', code: 'ГИХГ', type: 'Газар', contactEmail: 'info@immigration.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ШШЕГ' },  update: {}, create: { name: 'Шүүхийн шинжилгээний ерөнхий газар', code: 'ШШЕГ', type: 'Агентлаг', contactEmail: 'info@forensic.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'АЕГ' },   update: {}, create: { name: 'Архивын ерөнхий газар', code: 'АЕГ', type: 'Агентлаг', contactEmail: 'info@archives.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ДХИС' },  update: {}, create: { name: 'Дотоод хэргийн их сургууль', code: 'ДХИС', type: 'Боловсролын байгууллага', contactEmail: 'info@dkhis.edu.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ТТАНЭ' }, update: {}, create: { name: 'Төрийн тусгай албан хаагчдын нэгдсэн эмнэлэг', code: 'ТТАНЭ', type: 'Эмнэлэг', contactEmail: 'info@hospital.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ХЗҮХ' },  update: {}, create: { name: 'Хууль зүйн үндэсний хүрээлэн', code: 'ХЗҮХ', type: 'Хүрээлэн', contactEmail: 'info@lri.gov.mn', active: true } }),
    prisma.organization.upsert({ where: { code: 'ХЗТТ' },  update: {}, create: { name: 'Хууль зүйн туслалцааны төв', code: 'ХЗТТ', type: 'Төв', contactEmail: 'info@legalaid.gov.mn', active: false } }),
  ]);

  const [mojha, police, border, court, burtgel, immigration, forensic, archive, university, hospital] = orgs;
  console.log(`  ✓ ${orgs.length} organizations`);

  // --- Users ---
  const sysadminHash  = await bcrypt.hash('Admin1234!', 10);
  const orgAdminHash  = await bcrypt.hash('`OrgAdmin1!`', 10);
  const inspectorHash = await bcrypt.hash('Inspector1!', 10);
  const userHash      = await bcrypt.hash('User1234!', 10);

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: { role: 'sysadmin', email: 'admin@mojha.gov.mn', firstName: 'администратор', lastName: 'Системийн', fullName: 'Системийн администратор' },
    create: { username: 'admin', email: 'admin@mojha.gov.mn', passwordHash: sysadminHash, firstName: 'администратор', lastName: 'Системийн', fullName: 'Системийн администратор', role: 'sysadmin', organizationId: mojha.id },
  });
  await prisma.user.upsert({
    where: { username: 'orgadmin1' },
    update: { email: 'baterdene@police.gov.mn', firstName: 'Бат-Эрдэнэ', lastName: 'Х.' },
    create: { username: 'orgadmin1', email: 'baterdene@police.gov.mn', passwordHash: orgAdminHash, firstName: 'Бат-Эрдэнэ', lastName: 'Х.', fullName: 'Х. Бат-Эрдэнэ', role: 'org_admin', organizationId: police.id },
  });
  await prisma.user.upsert({
    where: { username: 'inspector1' },
    update: { email: 'tserendorj@mojha.gov.mn', firstName: 'Цэрэндорж', lastName: 'Б.' },
    create: { username: 'inspector1', email: 'tserendorj@mojha.gov.mn', passwordHash: inspectorHash, firstName: 'Цэрэндорж', lastName: 'Б.', fullName: 'Б. Цэрэндорж', role: 'inspector', organizationId: mojha.id },
  });
  await prisma.user.upsert({
    where: { username: 'user1' },
    update: { role: 'user', email: 'nomin@police.gov.mn', firstName: 'Номин', lastName: 'Д.' },
    create: { username: 'user1', email: 'nomin@police.gov.mn', passwordHash: userHash, firstName: 'Номин', lastName: 'Д.', fullName: 'Д. Номин', role: 'user', organizationId: police.id },
  });
  console.log('  ✓ 4 users (admin / orgadmin1 / inspector1 / user1)');

  // --- Inspection Plans ---
  const plans = [
    { number: '1.1', category: 'planned',     subject: 'Нийтийн хэг дэг журмын хяналт',                  scope: 'Цагдаагийн ерөнхий газарт харьяалагдах нэгжүүдийн үйл ажиллагаа',      startDate: '2026-02-01', endDate: '2026-02-28', responsibleUnit: 'Хяналт шалгалтын хэлтэс', orgId: police.id,      year: 2026, completionPct: 100 },
    { number: '1.2', category: 'planned',     subject: 'Санхүүгийн зарцуулалтын хяналт',                  scope: 'Хил хамгаалах ерөнхий газрын санхүүгийн үйл ажиллагаа, тайлан',        startDate: '2026-03-01', endDate: '2026-03-31', responsibleUnit: 'Санхүүгийн хяналтын хэлтэс', orgId: border.id,      year: 2026, completionPct: 75 },
    { number: '1.3', category: 'planned',     subject: 'Хүний нөөцийн бодлого хэрэгжилт',                  scope: 'Шүүхийн шийдвэр гүйцэтгэх ерөнхий газрын кадрын бодлого',              startDate: '2026-04-01', endDate: '2026-04-30', responsibleUnit: 'Хяналт шалгалтын хэлтэс', orgId: court.id,       year: 2026, completionPct: 0 },
    { number: '2.1', category: 'preventive',  subject: 'Авлига, ашиг сонирхлын зөрчлөөс урьдчилан сэргийлэх', scope: 'Улсын бүртгэлийн ерөнхий газрын нэгж, ажилтнуудын дунд хийх сургалт', startDate: '2026-01-15', endDate: '2026-01-31', responsibleUnit: 'Авлигын эсрэг нэгж',      orgId: burtgel.id,     year: 2026, completionPct: 100, note: 'Авлигатай тэмцэх газрын зөвлөмжийн дагуу' },
    { number: '2.2', category: 'preventive',  subject: 'Мэдээллийн аюулгүй байдлын хяналт',               scope: 'Гадаадын иргэн, харьяатын газрын мэдээллийн сангийн аюулгүй байдал',    startDate: '2026-05-01', endDate: '2026-05-31', responsibleUnit: 'Мэдээллийн технологийн хэлтэс', orgId: immigration.id, year: 2026, completionPct: 0 },
    { number: '3.1', category: 'performance', subject: 'Гүйцэтгэлийн үнэлгээний хяналт',                  scope: 'Шүүхийн шинжилгээний ерөнхий газрын жилийн гүйцэтгэлийн тайланд хяналт', startDate: '2026-03-15', endDate: '2026-04-15', responsibleUnit: 'Гүйцэтгэлийн үнэлгээний нэгж', orgId: forensic.id,    year: 2026, completionPct: 50 },
    { number: '3.2', category: 'performance', subject: 'Архивын үйл ажиллагааны үнэлгээ',                  scope: 'Архивын ерөнхий газрын баримт бичгийн хадгалалт, хамгаалалт',          startDate: '2026-06-01', endDate: '2026-06-30', responsibleUnit: 'Хяналт шалгалтын хэлтэс', orgId: archive.id,     year: 2026, completionPct: 0 },
    { number: '1.1', category: 'planned',     subject: 'Сургалтын чанарын хяналт',                         scope: 'Дотоод хэргийн их сургуулийн боловсролын стандарт хэрэгжилт',          startDate: '2025-10-01', endDate: '2025-10-31', responsibleUnit: 'Хяналт шалгалтын хэлтэс', orgId: university.id,  year: 2025, completionPct: 100 },
    { number: '1.2', category: 'planned',     subject: 'Эмнэлгийн үйлчилгээний хяналт',                   scope: 'Нэгдсэн эмнэлгийн тусламж, үйлчилгээний чанар, хүртээмж',              startDate: '2025-09-01', endDate: '2025-09-30', responsibleUnit: 'Эрүүл мэндийн хяналтын нэгж', orgId: hospital.id,    year: 2025, completionPct: 100 },
  ];

  for (const p of plans) {
    await prisma.inspectionPlan.create({ data: p as any });
  }
  console.log(`  ✓ ${plans.length} inspection plans`);

  // --- Inspections ---
  const ins1 = await prisma.inspection.create({ data: { orgId: police.id,     type: 'planned',     subject: 'Санхүүгийн үйл ажиллагааны дотоод хяналт шалгалт', startDate: '2026-02-03', endDate: '2026-02-21', teamLeader: 'Б. Цэрэндорж',  members: JSON.stringify(['Г. Наранцэцэг', 'О. Батбаяр']),  secretary: 'Т. Мөнхзул', violationCount: 2, violationAmount: 16700000, resolution: 'Зөрчлийг арилгах тухай актыг бичиж, хариуцлага тооцохыг тус байгууллагад даалгасан.', year: 2026 } });
  const ins2 = await prisma.inspection.create({ data: { orgId: border.id,     type: 'planned',     subject: 'Тоног төхөөрөмжийн засвар үйлчилгээний хяналт',       startDate: '2026-03-05', endDate: '2026-03-19', teamLeader: 'Д. Энхбаяр',   members: JSON.stringify(['Т. Ариунаа', 'Н. Батсуурь']),     secretary: 'С. Уянга',    violationCount: 1, violationAmount: 8750000,  resolution: 'Зөрчлийг тогтоож, гэрээний нөхцлийг шинэчлэхийг даалгасан.', year: 2026 } });
  const ins3 = await prisma.inspection.create({ data: { orgId: burtgel.id,    type: 'preventive',  subject: 'Авлигаас урьдчилан сэргийлэх сургалт, үнэлгээ',       startDate: '2026-01-17', endDate: '2026-01-28', teamLeader: 'Б. Цэрэндорж',  members: JSON.stringify(['Д. Номин']),                       secretary: 'Т. Мөнхзул', violationCount: 1, violationAmount: 0,        resolution: 'Ажилтнуудын мэдлэг мэдээллийг дээшлүүлэх сургалт зохион байгуулахыг даалгасан.', year: 2026 } });
  const ins4 = await prisma.inspection.create({ data: { orgId: court.id,      type: 'planned',     subject: 'Цалин хөлсний тооцооны хяналт',                        startDate: '2025-11-03', endDate: '2025-11-14', teamLeader: 'Г. Наранцэцэг', members: JSON.stringify(['О. Батбаяр', 'Т. Ариунаа']),      secretary: 'Н. Сансар',   violationCount: 1, violationAmount: 3600000,  resolution: 'Илүү олгосон дүнг нөхөн авч, нягтлан бодох систем сайжруулахыг даалгасан.', year: 2025 } });
  const ins5 = await prisma.inspection.create({ data: { orgId: university.id, type: 'performance', subject: 'Сургалтын чанарын гүйцэтгэлийн үнэлгээ',               startDate: '2025-10-06', endDate: '2025-10-24', teamLeader: 'Д. Энхбаяр',   members: JSON.stringify(['Б. Дэлгэрмаа', 'О. Батбаяр']),   secretary: 'С. Уянга',    violationCount: 1, violationAmount: 0,        resolution: 'Хөтөлбөрийг зохих журмын дагуу баталгаажуулахыг даалгасан.', year: 2025 } });
  console.log('  ✓ 5 inspections');

  // --- Violations ---
  await prisma.violation.createMany({
    data: [
      { orgId: police.id,     inspectionId: ins1.id, offenderPosition: 'Дарга',                        offenderName: 'Д. Болдбаатар',  summary: 'Тендер шалгаруулалтыг журмын дагуу явуулаагүй, гэрээ байгуулсан',             amount: 12500000, violatedLaw: 'Төрийн болон орон нутгийн өмчийн хөрөнгөөр бараа, ажил, үйлчилгээ худалдан авах тухай хууль', article: 'Зүйл 45, хэсэг 3', orgComment: 'Яаралтай шаардлагатай байсан тул журмыг чанд дагаж мөрдөх боломжгүй байсан', proposedAction: 'Торгууль ногдуулж, дахин тендер зарлах',   teamComment: 'Үндэслэл хангалтгүй. Зохих журмыг дагах боломжтой байсан.', year: 2026 },
      { orgId: police.id,     inspectionId: ins1.id, offenderPosition: 'Санхүүгийн дарга',             offenderName: 'Г. Энхтуяа',     summary: 'Урьдчилгаа төлбөрийг тайлагнаагүй, актлагдаагүй зардал',                      amount: 4200000,  violatedLaw: 'Нягтлан бодох бүртгэлийн тухай хууль',                                                           article: 'Зүйл 12, хэсэг 1', orgComment: 'Тайлагнах хугацаанд ажилтан чөлөөтэй байсан',                              proposedAction: 'Тайлагнах, нөхөн төлүүлэх',                teamComment: 'Хариуцлага тооцохыг зөвлөж байна.', year: 2026 },
      { orgId: border.id,     inspectionId: ins2.id, offenderPosition: 'Байгууллагын дарга',           offenderName: 'Б. Мөнхбат',     summary: 'Хилийн боомтын тоног төхөөрөмжийг хугацаанд нь засвар үйлчилгээ хийлгээгүй', amount: 8750000,  violatedLaw: 'Хил хамгаалах тухай хууль',                                                                     article: 'Зүйл 28, хэсэг 2', orgComment: 'Нийлүүлэгч компани хугацаа хойшлуулсан',                                  proposedAction: 'Нийлүүлэгчид торгууль ногдуулж, яаралтай засвар хийлгэх', teamComment: 'Гэрээнд хариуцлагын заалт тусгаагүй байсан нь дутагдалтай.', year: 2026 },
      { orgId: burtgel.id,    inspectionId: ins3.id, offenderPosition: 'Мэдээллийн технологийн мэргэжилтэн', offenderName: 'О. Ганбаяр', summary: 'Иргэний бүртгэлийн системийн нэвтрэх эрхийг зөвшөөрөлгүй хуваалцсан',       amount: 0,        violatedLaw: 'Кибер аюулгүй байдлын тухай хууль',                                                             article: 'Зүйл 19, хэсэг 4', orgComment: 'Техникийн яаралтай нөхцөл байдлаас болж хуваалцах шаардлага гарсан',     proposedAction: 'Сахилгын шийтгэл, эрхийн тохиргоог шинэчлэх',              teamComment: 'Нарийн процедур зөрчигдсөн. Хариуцлага тооцохыг шаардана.', year: 2026 },
      { orgId: court.id,      inspectionId: ins4.id, offenderPosition: 'Нягтлан бодогч',               offenderName: 'Н. Сүрэнхорлоо', summary: 'Ажилтнуудын цалин хөлс тооцоход алдаа гарч, илүү олгосон',                    amount: 3600000,  violatedLaw: 'Нягтлан бодох бүртгэлийн тухай хууль',                                                           article: 'Зүйл 15, хэсэг 2', orgComment: 'Программ хангамжийн алдааны улмаас гарсан',                                proposedAction: 'Илүү олгосон дүнг буцаан нөхөн авах',                       teamComment: 'Хянах систем байгуулах шаардлагатай.', year: 2025 },
      { orgId: university.id, inspectionId: ins5.id, offenderPosition: 'Тэнхимийн эрхлэгч',            offenderName: 'Д. Отгонбаяр',   summary: 'Сургалтын хөтөлбөрийг зөвшөөрөлгүй өөрчилсөн',                               amount: 0,        violatedLaw: 'Боловсролын тухай хууль',                                                                        article: 'Зүйл 33, хэсэг 1', orgComment: 'Практик хэрэгцээнд нийцүүлэн өөрчилсөн',                               proposedAction: 'Зөвшөөрлийн дагуу дахин батлуулах',                        teamComment: 'Журмын дагуу баталгаажуулах шаардлагатай.', year: 2025 },
    ],
  });
  console.log('  ✓ 6 violations');

  console.log('\n✅ Seed completed!\n');
  console.log('Default credentials:');
  console.log('  admin       / Admin1234!   (role: sysadmin)');
  console.log('  orgadmin1   / OrgAdmin1!   (role: org_admin, ЦЕГ)');
  console.log('  inspector1  / Inspector1!  (role: inspector)');
  console.log('  user1       / User1234!    (role: user, ЦЕГ)\n');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
