import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { SubCategory } from './entities/sub-category.entity';
import { CreateSubCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';

const CACHE_KEY_LIST = 'sub-category:list';

@Injectable()
export class SubCategoryService {
  constructor(
    @InjectRepository(SubCategory)
    private readonly subCategoryRepo: Repository<SubCategory>,
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
  ) {}

  async findAll(): Promise<SubCategory[]> {
    const cached = await this.cache.get<SubCategory[]>(CACHE_KEY_LIST);
    if (cached) return cached;

    const result = await this.subCategoryRepo.find({
      relations: ['category'],
      order: { name: 'ASC' },
    });
    await this.cache.set(CACHE_KEY_LIST, result);
    return result;
  }

  async findOne(id: string): Promise<SubCategory> {
    const cacheKey = `sub-category:${id}`;
    const cached = await this.cache.get<SubCategory>(cacheKey);
    if (cached) return cached;

    const sub = await this.subCategoryRepo.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!sub) throw new NotFoundException('Sub-categoria não encontrada');

    await this.cache.set(cacheKey, sub);
    return sub;
  }

  async create(dto: CreateSubCategoryDto): Promise<SubCategory> {
    const sub = this.subCategoryRepo.create(dto);
    const saved = await this.subCategoryRepo.save(sub);
    await this.cache.del(CACHE_KEY_LIST);
    return saved;
  }

  async update(id: string, dto: UpdateSubCategoryDto): Promise<SubCategory> {
    const sub = await this.findOne(id);
    Object.assign(sub, dto);
    const saved = await this.subCategoryRepo.save(sub);
    await Promise.all([
      this.cache.del(CACHE_KEY_LIST),
      this.cache.del(`sub-category:${id}`),
    ]);
    return saved;
  }

  async remove(id: string): Promise<void> {
    const sub = await this.findOne(id);
    await this.subCategoryRepo.remove(sub);
    await Promise.all([
      this.cache.del(CACHE_KEY_LIST),
      this.cache.del(`sub-category:${id}`),
    ]);
  }
}
