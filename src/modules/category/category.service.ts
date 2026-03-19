import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

const CACHE_KEY_LIST = 'category:list';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
  ) {}

  async findAll(): Promise<Category[]> {
    const cached = await this.cache.get<Category[]>(CACHE_KEY_LIST);
    if (cached) return cached;

    const result = await this.categoryRepo.find({ order: { name: 'ASC' } });
    await this.cache.set(CACHE_KEY_LIST, result);
    return result;
  }

  async findOne(id: string): Promise<Category> {
    const cacheKey = `category:${id}`;
    const cached = await this.cache.get<Category>(cacheKey);
    if (cached) return cached;

    const cat = await this.categoryRepo.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Categoria não encontrada');

    await this.cache.set(cacheKey, cat);
    return cat;
  }

  async create(dto: CreateCategoryDto): Promise<Category> {
    const cat = this.categoryRepo.create(dto);
    const saved = await this.categoryRepo.save(cat);
    await this.cache.del(CACHE_KEY_LIST);
    return saved;
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const cat = await this.findOne(id);
    Object.assign(cat, dto);
    const saved = await this.categoryRepo.save(cat);
    await Promise.all([
      this.cache.del(CACHE_KEY_LIST),
      this.cache.del(`category:${id}`),
    ]);
    return saved;
  }

  async remove(id: string): Promise<void> {
    const cat = await this.findOne(id);
    await this.categoryRepo.remove(cat);
    await Promise.all([
      this.cache.del(CACHE_KEY_LIST),
      this.cache.del(`category:${id}`),
    ]);
  }
}
