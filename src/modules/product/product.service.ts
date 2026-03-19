import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import slugify from 'slugify';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

function listKey(page: number, size: number) {
  return `product:list:${page}:${size}`;
}

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
  ) {}

  async findAll(page = 0, size = 10): Promise<PageResult<Product>> {
    const key = listKey(page, size);
    const cached = await this.cache.get<PageResult<Product>>(key);
    if (cached) return cached;

    const [content, totalElements] = await this.productRepo.findAndCount({
      skip: page * size,
      take: size,
      order: { createdAt: 'DESC' },
    });

    const result: PageResult<Product> = {
      content,
      totalElements,
      totalPages: Math.ceil(totalElements / size),
      number: page,
      size,
    };

    await this.cache.set(key, result);
    return result;
  }

  async findOne(id: string): Promise<Product> {
    const cacheKey = `product:${id}`;
    const cached = await this.cache.get<Product>(cacheKey);
    if (cached) return cached;

    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('Produto não encontrado');

    await this.cache.set(cacheKey, product);
    return product;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    const slug = slugify(dto.name, { lower: true, strict: true });
    const product = this.productRepo.create({ ...dto, slug });
    const saved = await this.productRepo.save(product);
    await this.invalidateListCache();
    return saved;
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    if (dto.name) {
      product.slug = slugify(dto.name, { lower: true, strict: true });
    }
    Object.assign(product, dto);
    const saved = await this.productRepo.save(product);
    await Promise.all([
      this.cache.del(`product:${id}`),
      this.invalidateListCache(),
    ]);
    return saved;
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepo.remove(product);
    await Promise.all([
      this.cache.del(`product:${id}`),
      this.invalidateListCache(),
    ]);
  }

  // Clears cached pages for default page size; extends naturally for others
  private async invalidateListCache(): Promise<void> {
    const keys = Array.from({ length: 10 }, (_, i) => listKey(i, 10));
    keys.push(...Array.from({ length: 5 }, (_, i) => listKey(i, 20)));
    await Promise.all(keys.map((k) => this.cache.del(k)));
  }
}
