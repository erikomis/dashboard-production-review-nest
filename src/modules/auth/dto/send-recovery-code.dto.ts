import { IsEmail } from 'class-validator';

export class SendRecoveryCodeDto {
  @IsEmail()
  email: string;
}
