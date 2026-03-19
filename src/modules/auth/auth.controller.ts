import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiCookieAuth,
} from '@nestjs/swagger';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { SendRecoveryCodeDto } from './dto/send-recovery-code.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RefreshGuard } from '../../common/guards/refresh.guard';
import { User } from '../user/entities/user.entity';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  @Throttle({ auth: {} })  // 5 tentativas/min — proteção contra brute force
  @ApiOperation({ summary: 'Autenticar usuário', description: 'Define cookies HttpOnly access_token e refresh_token. Limite: 5 req/min.' })
  @ApiOkResponse({ description: 'Usuário autenticado' })
  signIn(@Body() dto: SignInDto, @Res({ passthrough: true }) res: Response) {
    return this.authService.signIn(dto, res);
  }

  @Public()
  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ auth: {} })  // 5 tentativas/min — evita spam de contas
  @ApiOperation({ summary: 'Registrar novo usuário', description: 'Envia e-mail de ativação. Limite: 5 req/min.' })
  @ApiCreatedResponse({ description: 'Conta criada, e-mail de ativação enviado' })
  signUp(@Body() dto: SignUpDto) {
    return this.authService.signUp(dto);
  }

  @Public()
  @Get('activate/:token')
  @SkipThrottle()  // Token único por UUID, não há risco de abuso
  @ApiOperation({ summary: 'Ativar conta via token de e-mail' })
  activate(@Param('token') token: string, @Res() res: Response) {
    return this.authService.activate(token, res);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle()  // Usuário autenticado — sem risco
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Encerrar sessão e limpar cookies' })
  logout(@CurrentUser() user: User, @Res({ passthrough: true }) res: Response) {
    return this.authService.logout(user.id, res);
  }

  @Public()
  @UseGuards(RefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ refresh: {} })  // 10 rotações/min
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Rotacionar tokens via refresh_token cookie. Limite: 10 req/min.' })
  refresh(
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.refresh(user.id, res);
  }

  @Public()
  @Post('send-recovery-code/send')
  @HttpCode(HttpStatus.OK)
  @Throttle({ recovery: {} })  // 3 envios/10min — evita flood de e-mail
  @ApiOperation({ summary: 'Enviar código de recuperação de senha por e-mail. Limite: 3 req/10min.' })
  sendRecoveryCode(@Body() dto: SendRecoveryCodeDto) {
    return this.authService.sendRecoveryCode(dto.email);
  }

  @Public()
  @Patch('recovery-code/password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ recovery: {} })  // 3 tentativas/10min — evita adivinhar código
  @ApiOperation({ summary: 'Redefinir senha com código de recuperação. Limite: 3 req/10min.' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
}
