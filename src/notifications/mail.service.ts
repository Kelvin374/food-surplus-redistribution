import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { escapeHtml } from '../common/utils/format.util.js';

export interface MailContent {
  to: string;
  subject: string;
  text: string;
  html: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter?: Transporter;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('mail.host');
    if (!host) {
      this.logger.warn('SMTP is not configured; notification emails are disabled');
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port: this.config.getOrThrow<number>('mail.port'),
      secure: this.config.get('mail.secure') === true,
      auth: this.config.get('mail.user')
        ? {
            user: this.config.getOrThrow<string>('mail.user'),
            pass: this.config.getOrThrow<string>('mail.password'),
          }
        : undefined,
    });
  }

  async send(content: MailContent): Promise<void> {
    if (!this.transporter) return;
    try {
      const info = await this.transporter.sendMail({
        from: this.config.getOrThrow<string>('mail.from'),
        to: content.to,
        subject: content.subject,
        text: content.text,
        html: content.html,
      });
      this.logger.debug(`Email sent: ${info.response ?? 'ok'}`);
    } catch (error) {
      this.logger.warn(
        `Email delivery failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
