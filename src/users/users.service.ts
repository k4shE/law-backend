import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { AuditAction, AuditService } from '../audit/audit.service';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { ROLE_RULES } from '../permissions/role-rules';

interface AuthUser {
    id: string;
    username: string;
    role: string;
    organizationId: string | null;
}

const SAFE_FIELDS = {
    id: true, username: true, email: true, firstName: true, lastName: true,
    fullName: true, role: true,
    organizationId: true, active: true, createdAt: true, updatedAt: true,
    organization: { select: { id: true, name: true, code: true } },
} as const;

/** Build the canonical display name from the structured parts. */
export function buildFullName(lastName?: string | null, firstName?: string | null, fallback?: string): string {
    const parts = [lastName, firstName].map((s) => (s ?? '').trim()).filter(Boolean);
    if (parts.length > 0) return parts.join(' ');
    return (fallback ?? '').trim();
}

@Injectable()
export class UsersService {
    constructor(
        private prisma: PrismaService,
        private perms: PermissionsService,
        private audit: AuditService,
    ) {}

    private assertRoleAssignable(actor: AuthUser, targetRole: string | undefined) {
        if (!targetRole) return;
        if (!ROLE_RULES[targetRole]) {
            throw new ForbiddenException(`Эрх олдсонгүй: ${targetRole}`);
        }
        // Org-scoped admins (org_admin) cannot create sysadmin / inspector or grant cross-org powers.
        if (this.perms.isOrgScoped(actor) && (targetRole === 'sysadmin' || targetRole === 'inspector')) {
            throw new ForbiddenException('Энэ эрхийг олгох эрхгүй байна');
        }
    }

    async findAll(actor: AuthUser, search?: string) {
        const where: any = {};
        if (search) {
            where.OR = [
                { username: { contains: search } },
                { fullName: { contains: search } },
            ];
        }
        if (this.perms.isOrgScoped(actor) && actor.organizationId) {
            where.organizationId = actor.organizationId;
        }
        return this.prisma.user.findMany({
            where,
            select: SAFE_FIELDS,
            orderBy: { createdAt: 'desc' },
        });
    }

    async findOne(actor: AuthUser, id: string) {
        const user = await this.prisma.user.findUnique({ where: { id }, select: SAFE_FIELDS });
        if (!user) throw new NotFoundException('Хэрэглэгч олдсонгүй');
        if (this.perms.isOrgScoped(actor) && user.organizationId !== actor.organizationId) {
            throw new NotFoundException('Хэрэглэгч олдсонгүй');
        }
        return user;
    }

    async create(actor: AuthUser, dto: CreateUserDto) {
        this.assertRoleAssignable(actor, dto.role);

        const exists = await this.prisma.user.findUnique({ where: { username: dto.username } });
        if (exists) throw new ConflictException('Тухайн username-тэй хэрэглэгч бүртгэгдсэн байна');
        if (dto.email) {
            const emailTaken = await this.prisma.user.findUnique({ where: { email: dto.email } });
            if (emailTaken) throw new ConflictException('Тухайн и-мэйлээр өөр хэрэглэгч бүртгэгдсэн байна');
        }

        const passwordHash = await bcrypt.hash(dto.password, 10);
        const { password, organizationId, fullName, firstName, lastName, ...rest } = dto;

        let resolvedOrgId: string | undefined = organizationId;
        if (this.perms.isOrgScoped(actor)) {
            if (!actor.organizationId) {
                throw new ForbiddenException('Хэрэглэгчид байгууллага тохируулагдаагүй байна');
            }
            resolvedOrgId = actor.organizationId;
        }

        const resolvedFullName = buildFullName(lastName, firstName, fullName);
        if (!resolvedFullName) {
            throw new ConflictException('Хэрэглэгчийн нэрийг оруулна уу');
        }

        const created = await this.prisma.user.create({
            data: {
                ...rest,
                firstName: firstName ?? null,
                lastName: lastName ?? null,
                fullName: resolvedFullName,
                passwordHash,
                organizationId: resolvedOrgId,
            },
            select: SAFE_FIELDS,
        });
        await this.audit.log(actor, AuditAction.CREATE, 'user', created.id, {
            username: created.username, role: created.role, organizationId: created.organizationId,
        });
        return created;
    }

    async update(actor: AuthUser, id: string, dto: UpdateUserDto) {
        await this.findOne(actor, id);
        this.assertRoleAssignable(actor, dto.role);

        if (dto.username) {
            const conflict = await this.prisma.user.findFirst({
                where: { username: dto.username, NOT: { id } },
            });
            if (conflict) throw new ConflictException('Тухайн username-тэй хэрэглэгч бүртгэгдсэн байна');
        }
        if (dto.email) {
            const emailConflict = await this.prisma.user.findFirst({
                where: { email: dto.email, NOT: { id } },
            });
            if (emailConflict) throw new ConflictException('Тухайн и-мэйлээр өөр хэрэглэгч бүртгэгдсэн байна');
        }

        const { password, organizationId, fullName, firstName, lastName, ...rest } = dto;
        const data: any = { ...rest };
        if (password) data.passwordHash = await bcrypt.hash(password, 10);
        if (organizationId !== undefined) {
            data.organizationId = this.perms.isOrgScoped(actor)
                ? actor.organizationId
                : organizationId;
        }
        if (firstName !== undefined) data.firstName = firstName || null;
        if (lastName !== undefined)  data.lastName  = lastName  || null;
        if (firstName !== undefined || lastName !== undefined || fullName !== undefined) {
            // Re-derive fullName when any name component changed.
            const existing = await this.prisma.user.findUnique({ where: { id }, select: { firstName: true, lastName: true, fullName: true } });
            data.fullName = buildFullName(
                lastName !== undefined ? lastName : existing?.lastName,
                firstName !== undefined ? firstName : existing?.firstName,
                fullName ?? existing?.fullName,
            ) || existing?.fullName || '';
        }
        const updated = await this.prisma.user.update({ where: { id }, data, select: SAFE_FIELDS });
        await this.audit.log(actor, AuditAction.UPDATE, 'user', updated.id, {
            username: updated.username, role: updated.role,
        });
        return updated;
    }

    async remove(actor: AuthUser, id: string) {
        if (actor.id === id) {
            throw new ForbiddenException('Өөрийгөө устгах боломжгүй');
        }
        const target = await this.findOne(actor, id);
        const result = await this.prisma.user.delete({ where: { id } });
        await this.audit.log(actor, AuditAction.DELETE, 'user', id, { username: target.username });
        return result;
    }
}
