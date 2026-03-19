import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { UserService } from '../user/user.service';
import { MailService } from '../mail/mail.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

const RECOVERY_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRecoveryCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += RECOVERY_CHARS[Math.floor(Math.random() * RECOVERY_CHARS.length)];
  }
  return code;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
  ) {}

  private setTokenCookies(res: Response, accessToken: string, refreshToken: string) {
    const secure = this.config.get<boolean>('jwt.cookieSecure');
    const sameSite = this.config.get<string>('jwt.cookieSameSite') as 'strict' | 'lax' | 'none';

    res.cookie('access_token', accessToken, {
      httpOnly: true,
      secure,
      sameSite,
      maxAge: 900_000, // 15 minutes
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure,
      sameSite,
      maxAge: 604_800_000, // 7 days
      path: '/api/v1/auth/refresh',
    });
  }

  private clearTokenCookies(res: Response) {
    res.clearCookie('access_token');
    res.clearCookie('refresh_token', { path: '/api/v1/auth/refresh' });
  }

  private signTokens(userId: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const accessToken = this.jwtService.sign({ sub: userId }, {
      secret: this.config.get<string>('jwt.accessSecret')!,
      expiresIn: this.config.get<string>('jwt.accessExpiresIn')!,
    } as any);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const refreshToken = this.jwtService.sign({ sub: userId }, {
      secret: this.config.get<string>('jwt.refreshSecret')!,
      expiresIn: this.config.get<string>('jwt.refreshExpiresIn')!,
    } as any);

    return { accessToken, refreshToken };
  }

  async signIn(dto: SignInDto, res: Response) {
    const user = await this.userService.findByUsername(dto.username);
    if (!user) throw new UnauthorizedException('Credenciais inválidas');

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) throw new UnauthorizedException('Credenciais inválidas');

    if (!user.active)
      throw new UnauthorizedException('Conta não ativada. Verifique seu e-mail.');

    const { accessToken, refreshToken } = this.signTokens(user.id);
    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await this.userService.updateRefreshToken(user.id, refreshHash);

    this.setTokenCookies(res, accessToken, refreshToken);
    return user;
  }

  async signUp(dto: SignUpDto) {
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const activationToken = randomUUID();

    const user = await this.userService.create({
      name: dto.name,
      email: dto.email,
      username: dto.username,
      passwordHash,
      activationToken,
    });

    await this.mailService.sendActivationEmail(user.email, activationToken);
    return { message: 'Conta criada. Verifique seu e-mail para ativar.' };
  }

  async activate(token: string, res: Response) {
    const user = await this.userService.findByActivationToken(token);
    if (!user) throw new NotFoundException('Token de ativação inválido ou expirado');

    await this.userService.activateUser(user.id);

    const frontendUrl = this.config.get<string>('mail.frontendUrl');
    return res.redirect(`${frontendUrl}?activated=true`);
  }

  async logout(userId: string, res: Response) {
    await this.userService.updateRefreshToken(userId, null);
    this.clearTokenCookies(res);
    return true;
  }

  async refresh(userId: string, res: Response) {
    const user = await this.userService.findById(userId);
    if (!user) throw new UnauthorizedException();

    const { accessToken, refreshToken } = this.signTokens(user.id);
    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await this.userService.updateRefreshToken(user.id, refreshHash);

    this.setTokenCookies(res, accessToken, refreshToken);
    return user;
  }

  async sendRecoveryCode(email: string) {
    const user = await this.userService.findByEmail(email);
    if (!user) {
      // Don't reveal if email exists
      return { message: 'Se o e-mail estiver cadastrado, você receberá um código em breve.' };
    }

    const code = generateRecoveryCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await this.userService.setRecoveryCode(user.id, code, expiresAt);
    await this.mailService.sendRecoveryCode(user.email, code);

    return { message: 'Se o e-mail estiver cadastrado, você receberá um código em breve.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.userService.findByEmail(dto.email);
    if (!user || !user.recoveryCode || !user.recoveryCodeExpiresAt) {
      throw new BadRequestException('Código inválido ou expirado');
    }

    if (user.recoveryCode !== dto.recoveryCode) {
      throw new BadRequestException('Código inválido ou expirado');
    }

    if (new Date() > user.recoveryCodeExpiresAt) {
      throw new BadRequestException('Código expirado');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    await this.userService.resetPassword(user.id, passwordHash);

    return { message: 'Senha redefinida com sucesso' };
  }
}
