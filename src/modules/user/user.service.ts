import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

interface CreateUserData {
  name: string;
  email: string;
  username: string;
  passwordHash: string;
  activationToken: string;
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email } });
  }

  async findByActivationToken(token: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { activationToken: token } });
  }

  async create(data: CreateUserData): Promise<User> {
    const existing = await this.userRepo.findOne({
      where: [{ email: data.email }, { username: data.username }],
    });
    if (existing) {
      throw new ConflictException('E-mail ou nome de usuário já cadastrado');
    }

    const user = this.userRepo.create(data);
    return this.userRepo.save(user);
  }

  async activateUser(id: string): Promise<void> {
    await this.userRepo.update(id, { active: true, activationToken: null });
  }

  async updateRefreshToken(id: string, refreshTokenHash: string | null): Promise<void> {
    await this.userRepo.update(id, { refreshTokenHash });
  }

  async setRecoveryCode(id: string, code: string, expiresAt: Date): Promise<void> {
    await this.userRepo.update(id, { recoveryCode: code, recoveryCodeExpiresAt: expiresAt });
  }

  async resetPassword(id: string, passwordHash: string): Promise<void> {
    await this.userRepo.update(id, {
      passwordHash,
      recoveryCode: null,
      recoveryCodeExpiresAt: null,
    });
  }
}
