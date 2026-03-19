import 'dotenv/config';
import { AppDataSource } from './data-source';
import { Permission } from '../modules/user/entities/permission.entity';
import { Role } from '../modules/user/entities/role.entity';

const PERMISSIONS = [
  'category:read',
  'category:write',
  'sub-category:read',
  'sub-category:write',
  'product:read',
  'product:write',
  'review:read',
  'review:write',
  'user:read',
];

const ROLES: { name: string; permissions: string[] }[] = [
  {
    name: 'ADMIN',
    permissions: PERMISSIONS,
  },
  {
    name: 'USER',
    permissions: ['category:read', 'sub-category:read', 'product:read', 'review:read', 'review:write'],
  },
];

async function seed() {
  await AppDataSource.initialize();
  console.log('Database connected');

  const permRepo = AppDataSource.getRepository(Permission);
  const roleRepo = AppDataSource.getRepository(Role);

  // Upsert permissions
  const permMap = new Map<string, Permission>();
  for (const name of PERMISSIONS) {
    let perm = await permRepo.findOne({ where: { name } });
    if (!perm) {
      perm = permRepo.create({ name });
      perm = await permRepo.save(perm);
      console.log(`Created permission: ${name}`);
    }
    permMap.set(name, perm);
  }

  // Upsert roles
  for (const { name, permissions } of ROLES) {
    let role = await roleRepo.findOne({ where: { name }, relations: ['permissions'] });
    if (!role) {
      role = roleRepo.create({ name });
    }
    role.permissions = permissions.map((p) => permMap.get(p)!);
    await roleRepo.save(role);
    console.log(`Upserted role: ${name} (${permissions.length} permissions)`);
  }

  await AppDataSource.destroy();
  console.log('Seed completed');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
