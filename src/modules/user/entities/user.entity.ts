import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Role } from './role.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column({ unique: true })
  username: string;

  @Exclude()
  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ default: false })
  active: boolean;

  @Exclude()
  @Column({ name: 'activation_token', nullable: true, unique: true, type: 'varchar' })
  activationToken: string | null;

  @Exclude()
  @Column({ name: 'recovery_code', nullable: true, length: 4, type: 'varchar' })
  recoveryCode: string | null;

  @Exclude()
  @Column({ name: 'recovery_code_expires_at', nullable: true, type: 'timestamptz' })
  recoveryCodeExpiresAt: Date | null;

  @Exclude()
  @Column({ name: 'refresh_token_hash', nullable: true, type: 'varchar' })
  refreshTokenHash: string | null;

  @ManyToMany(() => Role, (role) => role.users, { eager: true })
  @JoinTable()
  roles: Role[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
