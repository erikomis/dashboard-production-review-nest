import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Review } from './entities/review.entity';
import { ReviewService } from './review.service';
import { ReviewController } from './review.controller';
import { ReviewSseService } from './review-sse.service';
import { KafkaModule } from '../kafka/kafka.module';

@Module({
  imports: [TypeOrmModule.forFeature([Review]), KafkaModule],
  providers: [ReviewService, ReviewSseService],
  controllers: [ReviewController],
})
export class ReviewModule {}
