import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { getRule } from '../permissions/role-rules';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password-reset.dto';
import { UpdateProfileDto, ChangePasswordDto } from './dto/profile.dto';
import { buildFullName } from '../users/users.service';
import { MailerService } from './mailer.service';

@Injectable()
export class AuthService {
  private readonly resetTokenTtlMinutes = 60;

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private perms: PermissionsService,
    private mailer: MailerService,
  ) {}

  private buildUserPayload(user: { id: string; username: string; email: string | null; firstName: string | null; lastName: string | null; fullName: string; role: string; organizationId: string | null }) {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      role: user.role,
      organizationId: user.organizationId,
      modules: this.perms.modulesForRole(user.role),
      permissions: this.perms.permissionsForRole(user.role),
      rule: getRule(user.role) ?? null,
    };
  }

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { username: dto.username } });
    if (exists) throw new ConflictException('Тухайн нэвтрэх нэр аль хэдийн бүртгэгдсэн байна');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    // Mongolian convention: lastName (patronymic/surname) precedes firstName.
    const fullName = buildFullName(dto.lastName, dto.firstName, `${dto.firstName ?? ''} ${dto.lastName ?? ''}`);

    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        passwordHash,
        firstName: dto.firstName ?? null,
        lastName: dto.lastName ?? null,
        fullName,
      },
    });

    const tokens = await this.generateTokens(user.id, user.username, user.role);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: this.buildUserPayload(user),
    };
  }

  /**
   * Append a `LOGIN_FAILED` audit row. Failures are swallowed — auditing must
   * never block the user-facing operation. We do **not** record the password,
   * only the attempted username and a coarse reason code.
   */
  private async recordFailedLogin(username: string, reason: 'unknown_user' | 'inactive' | 'bad_password') {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: null,
          action: 'LOGIN_FAILED',
          resource: 'auth',
          detail: JSON.stringify({ username, reason }),
        },
      });
    } catch {
      // ignore
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });

    if (!user || !user.active) {
      await this.recordFailedLogin(dto.username, user ? 'inactive' : 'unknown_user');
      throw new UnauthorizedException('Нэвтрэх нэр эсвэл нууц үг буруу байна');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      await this.recordFailedLogin(dto.username, 'bad_password');
      throw new UnauthorizedException('Нэвтрэх нэр эсвэл нууц үг буруу байна');
    }

    const tokens = await this.generateTokens(user.id, user.username, user.role);

    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        resource: 'auth',
        detail: `User ${user.username} logged in`,
      },
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: this.buildUserPayload(user),
    };
  }

  async refresh(refreshToken: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      if (stored) {
        await this.prisma.refreshToken.delete({ where: { id: stored.id } });
      }
      throw new UnauthorizedException('Refresh token хүчингүй байна');
    }

    await this.prisma.refreshToken.delete({ where: { id: stored.id } });

    const tokens = await this.generateTokens(
      stored.user.id,
      stored.user.username,
      stored.user.role,
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Хэрэглэгч олдсонгүй');
    return this.buildUserPayload(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Хэрэглэгч олдсонгүй');

    if (dto.email && dto.email !== user.email) {
      const taken = await this.prisma.user.findFirst({ where: { email: dto.email, NOT: { id: userId } } });
      if (taken) throw new ConflictException('Тухайн и-мэйлээр өөр хэрэглэгч бүртгэгдсэн байна');
    }

    const data: any = {};
    if (dto.firstName !== undefined) data.firstName = dto.firstName || null;
    if (dto.lastName  !== undefined) data.lastName  = dto.lastName  || null;
    if (dto.email     !== undefined) data.email     = dto.email     || null;

    if (dto.firstName !== undefined || dto.lastName !== undefined) {
      data.fullName = buildFullName(
        dto.lastName  !== undefined ? dto.lastName  : user.lastName,
        dto.firstName !== undefined ? dto.firstName : user.firstName,
        user.fullName,
      ) || user.fullName;
    }

    const updated = await this.prisma.user.update({ where: { id: userId }, data });
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'PROFILE_UPDATE',
        resource: 'auth',
        resourceId: userId,
        detail: JSON.stringify({ keys: Object.keys(data) }),
      },
    });
    return this.buildUserPayload(updated);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Хэрэглэгч олдсонгүй');

    const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Одоогийн нууц үг буруу байна');

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      // Force re-login on every device.
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
    ]);
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'PASSWORD_CHANGE',
        resource: 'auth',
        resourceId: userId,
        detail: 'Self-service password change',
      },
    });
    return { ok: true };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    // Always return the same response so we don't leak which emails are registered.
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (user && user.active) {
      // Wipe any earlier outstanding tokens for this user — only the most recent should be live.
      await this.prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, usedAt: null },
      });
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + this.resetTokenTtlMinutes * 60_000);
      await this.prisma.passwordResetToken.create({
        data: { token, userId: user.id, expiresAt },
      });

      const frontendUrl = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3001';
      const link = `${frontendUrl}/reset-password?token=${token}`;
      // Fire-and-await: failures are logged inside the mailer so the request still 200s.
      await this.mailer.sendPasswordReset(user.email!, link, this.resetTokenTtlMinutes);

      await this.prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'PASSWORD_RESET_REQUEST',
          resource: 'auth',
          resourceId: user.id,
          detail: `Reset link issued for ${user.email}`,
        },
      });
    }
    return { ok: true };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const stored = await this.prisma.passwordResetToken.findUnique({
      where: { token: dto.token },
    });
    if (!stored || stored.usedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Холбоос хүчингүй эсвэл хугацаа дууссан байна');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: stored.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: stored.id },
        data: { usedAt: new Date() },
      }),
      // Force a full re-login on every device.
      this.prisma.refreshToken.deleteMany({ where: { userId: stored.userId } }),
    ]);

    await this.prisma.auditLog.create({
      data: {
        userId: stored.userId,
        action: 'PASSWORD_RESET',
        resource: 'auth',
        resourceId: stored.userId,
        detail: 'Password reset via email link',
      },
    });

    return { ok: true };
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'LOGOUT',
        resource: 'auth',
      },
    });
  }

  private async generateTokens(userId: string, username: string, role: string) {
    const payload = { sub: userId, username, role };

    const accessToken = this.jwt.sign(payload, {
      expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = this.jwt.sign(payload, {
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
      secret: this.config.get('JWT_SECRET') + '_refresh',
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.refreshToken.create({
      data: { token: refreshToken, userId, expiresAt },
    });

    return { accessToken, refreshToken };
  }
}
