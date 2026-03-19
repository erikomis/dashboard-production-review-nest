import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { ReviewSseService } from './review-sse.service';

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly reviewSseService: ReviewSseService,
  ) {}

  async findAll(page = 0, size = 10): Promise<PageResult<Review>> {
    const [content, totalElements] = await this.reviewRepo.findAndCount({
      skip: page * size,
      take: size,
      order: { createdAt: 'DESC' },
      relations: ['product'],
    });

    return {
      content,
      totalElements,
      totalPages: Math.ceil(totalElements / size),
      number: page,
      size,
    };
  }

  async findOne(id: string): Promise<Review> {
    const review = await this.reviewRepo.findOne({ where: { id }, relations: ['product'] });
    if (!review) throw new NotFoundException('Avaliação não encontrada');
    return review;
  }

  async create(dto: CreateReviewDto): Promise<Review> {
    const review = this.reviewRepo.create(dto);
    const saved = await this.reviewRepo.save(review);

    // Emit SSE event for real-time dashboard notification
    this.reviewSseService.emit(saved);

    // Publish Kafka event for external monitoring service (MongoDB)
    await this.kafkaProducer.publish('review-created', {
      reviewId: saved.id,
      productId: saved.productId,
      rating: saved.rating,
      title: saved.title,
      createdAt: saved.createdAt,
    });

    return saved;
  }

  async update(id: string, dto: UpdateReviewDto): Promise<Review> {
    const review = await this.findOne(id);
    Object.assign(review, dto);
    return this.reviewRepo.save(review);
  }

  async remove(id: string): Promise<void> {
    const review = await this.findOne(id);
    await this.reviewRepo.remove(review);
  }
}
