import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  async sendActivationEmail(email: string, token: string): Promise<void> {
    const appUrl = this.config.get<string>('mail.appUrl');
    const link = `${appUrl}/auth/activate/${token}`;

    try {
      await this.mailer.sendMail({
        to: email,
        subject: 'Ative sua conta',
        template: 'activation',
        context: { link },
      });
    } catch (err) {
      this.logger.error(`Falha ao enviar email de ativação para ${email}: ${(err as Error).message}`);
    }
  }

  async sendRecoveryCode(email: string, code: string): Promise<void> {
    try {
      await this.mailer.sendMail({
        to: email,
        subject: 'Código de recuperação de senha',
        template: 'recovery',
        context: { code },
      });
    } catch (err) {
      this.logger.error(`Falha ao enviar código de recuperação para ${email}: ${(err as Error).message}`);
    }
  }
}
