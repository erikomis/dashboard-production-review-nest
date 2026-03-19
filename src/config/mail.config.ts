import { registerAs } from '@nestjs/config';

export default registerAs('mail', () => ({
  host: process.env.MAIL_HOST ?? 'smtp.gmail.com',
  port: parseInt(process.env.MAIL_PORT ?? '587', 10),
  user: process.env.MAIL_USER ?? '',
  password: process.env.MAIL_PASSWORD ?? '',
  from: process.env.MAIL_FROM ?? 'noreply@dashboard.com',
  secure: process.env.MAIL_SECURE === 'true',
  appUrl: process.env.APP_URL ?? 'http://localhost:3000/api/v1',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
}));
