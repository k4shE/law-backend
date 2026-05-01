import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  organizationId: string | null;
}

const MONTH_LABELS = ['1-р','2-р','3-р','4-р','5-р','6-р','7-р','8-р','9-р','10-р','11-р','12-р'];

const TYPE_META: Record<string, { label: string; color: string }> = {
  planned:     { label: 'Төлөвлөгөөт',         color: '#1B3A6B' },
  preventive:  { label: 'Урьдчилан сэргийлэх', color: '#1A7A4A' },
  performance: { label: 'Гүйцэтгэлийн',         color: '#C8952A' },
  unplanned:   { label: 'Төлөвлөгөөт бус',      color: '#C0392B' },
};

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private perms: PermissionsService,
  ) {}

  async getStats(user: AuthUser, year: number, orgId?: string) {
    const planWhere: any  = { year };
    const insWhere: any   = { year };
    const vioWhere: any   = { year };
    if (orgId) {
      planWhere.orgId = orgId;
      insWhere.orgId  = orgId;
      vioWhere.orgId  = orgId;
    }
    this.perms.applyScope(user, planWhere);
    this.perms.applyScope(user, insWhere);
    this.perms.applyScope(user, vioWhere);

    const [plans, inspections, violations] = await Promise.all([
      this.prisma.inspectionPlan.findMany({ where: planWhere }),
      this.prisma.inspection.findMany({
        where: insWhere,
        include: { organization: { select: { id: true, name: true, code: true } } },
        orderBy: { startDate: 'desc' },
      }),
      this.prisma.violation.findMany({ where: vioWhere }),
    ]);

    // Scalar stats
    const totalPlans    = plans.length;
    const completionPct = totalPlans > 0
      ? Math.round(plans.reduce((s, p) => s + p.completionPct, 0) / totalPlans)
      : 0;
    const totalViolations = violations.length;
    const totalAmount     = violations.reduce((s, v) => s + v.amount, 0);

    // inspectionsByType
    const inspectionsByType: Record<string, number> = {};
    inspections.forEach((i) => {
      inspectionsByType[i.type] = (inspectionsByType[i.type] ?? 0) + 1;
    });

    // typeBreakdown
    const typeBreakdown = Object.entries(TYPE_META).map(([type, meta]) => ({
      type,
      label: meta.label,
      color: meta.color,
      count: inspectionsByType[type] ?? 0,
    }));

    // monthlyTrend
    const monthlyCounts   = Array(12).fill(0);
    const monthlyVioCount = Array(12).fill(0);
    const monthlyAmounts  = Array(12).fill(0);

    inspections.forEach((ins) => {
      const m = parseInt(ins.startDate.split('-')[1]) - 1;
      if (m >= 0 && m < 12) {
        monthlyCounts[m]++;
        monthlyVioCount[m] += ins.violationCount;
        monthlyAmounts[m]  += ins.violationAmount;
      }
    });

    const monthlyTrend = MONTH_LABELS.map((label, i) => ({
      month:       label,
      inspections: monthlyCounts[i],
      violations:  monthlyVioCount[i],
      amount:      monthlyAmounts[i],
    }));

    // orgBreakdown (top 6)
    const orgMap: Record<string, any> = {};
    inspections.forEach((ins) => {
      if (!orgMap[ins.orgId]) {
        orgMap[ins.orgId] = {
          code: (ins.organization as any)?.code ?? ins.orgId,
          name: (ins.organization as any)?.name ?? ins.orgId,
          inspections: 0,
          violations:  0,
        };
      }
      orgMap[ins.orgId].inspections++;
      orgMap[ins.orgId].violations += ins.violationCount;
    });

    const orgBreakdown = Object.values(orgMap)
      .sort((a, b) => b.inspections - a.inspections)
      .slice(0, 6);

    // recentInspections (last 6, sorted desc)
    const recentInspections = [...inspections]
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
      .slice(0, 6)
      .map((i: any) => ({
        ...i,
        members: JSON.parse(i.members || '[]'),
        inspectedOrg: i.organization?.name ?? i.orgId,
      }));

    return {
      totalPlans,
      completionPct,
      totalViolations,
      totalAmount,
      inspectionsByType,
      recentInspections,
      monthlyTrend,
      typeBreakdown,
      orgBreakdown,
    };
  }
}
