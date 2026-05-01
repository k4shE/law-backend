import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

/**
 * Sends transactional email via SMTP.
 *
 * If `SMTP_HOST` is not configured, falls back to logging the message body so
 * developers can copy the link without standing up a real SMTP server. Network
 * failures are caught and logged — sending email must never block a user-facing
 * operation.
 */
@Injectable()
export class MailerService implements OnModuleInit {
  private readonly logger = new Logger(MailerService.name);
  private transporter: Transporter | null = null;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    const host = this.config.get<string>('SMTP_HOST');
    if (!host) {
      this.logger.warn('SMTP_HOST not set — emails will be logged to console only.');
      return;
    }
    this.transporter = nodemailer.createTransport({
      host,
      port: Number(this.config.get<string>('SMTP_PORT', '587')),
      secure: this.config.get<string>('SMTP_SECURE') === 'true',
      auth: this.config.get<string>('SMTP_USER')
        ? {
            user: this.config.get<string>('SMTP_USER'),
            pass: this.config.get<string>('SMTP_PASS'),
          }
        : undefined,
    });
    this.transporter
      .verify()
      .then(() => this.logger.log(`SMTP transport ready (${host})`))
      .catch((e) =>
        this.logger.warn(`SMTP verify failed (${host}): ${(e as Error).message}`),
      );
  }

  private from(): string {
    return (
      this.config.get<string>('SMTP_FROM') ??
      this.config.get<string>('SMTP_USER') ??
      'no-reply@example.mn'
    );
  }

  async sendPasswordReset(to: string, link: string, ttlMinutes: number) {
    const subject = 'Нууц үг сэргээх — ХЗДХ Хяналт';
    const text = [
      'Нууц үг сэргээх хүсэлт ирлээ.',
      '',
      `Доорх холбоос дээр дарж шинэ нууц үгээ тогтооно уу:`,
      link,
      '',
      `Холбоос ${ttlMinutes} минутын дотор хүчинтэй.`,
      'Хэрэв та энэ хүсэлтийг гаргаагүй бол энэ захидлыг үл тоомсорло.',
    ].join('\n');
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#222">
        <h2 style="margin:0 0 12px;color:#1B3A6B">Нууц үг сэргээх</h2>
        <p>Та өөрийн бүртгэлийн нууц үгээ сэргээх.</p>
        <p style="margin:24px 0">
          <a href="${link}" style="background:#1B3A6B;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;display:inline-block">
            Нууц үгээ шинэчлэх
          </a>
        </p>
        <p style="font-size:12px;color:#666">
          Холбоос ${ttlMinutes} минутын дотор хүчинтэй.<br/>
          Хэрэв та хүсэлт гаргаагүй бол холбогдох хүмүүсд хандана уу.
        </p>
        <p style="font-size:11px;color:#999;word-break:break-all">${link}</p>
      </div>
    `;

    if (!this.transporter) {
      this.logger.log(`[mail-fallback] To: ${to} | Subject: ${subject}\n${text}`);
      return;
    }

    try {
      const info = await this.transporter.sendMail({
        from: this.from(),
        to,
        subject,
        text,
        html,
      });
      this.logger.log(`Sent password reset to ${to} (id=${info.messageId})`);
    } catch (e) {
      this.logger.error(`Failed to send password reset to ${to}: ${(e as Error).message}`);
    }
  }
}
