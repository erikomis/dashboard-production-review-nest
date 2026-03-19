import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Query,
  Sse,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiCookieAuth,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Observable } from 'rxjs';
import { ReviewService } from './review.service';
import { ReviewSseService, SseEvent } from './review-sse.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@ApiTags('review')
@ApiCookieAuth('access_token')
@Controller('review')
export class ReviewController {
  constructor(
    private readonly reviewService: ReviewService,
    private readonly reviewSseService: ReviewSseService,
  ) {}

  @Get('list')
  @ApiOperation({ summary: 'Listar avaliações paginadas (sem cache)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'size', required: false, type: Number, example: 10 })
  @ApiOkResponse({
    description: 'Página de avaliações com produto relacionado',
  })
  list(@Query('page') page = '0', @Query('size') size = '10') {
    return this.reviewService.findAll(Number(page), Number(size));
  }

  @Get('get')
  @ApiOperation({ summary: 'Buscar avaliação por ID' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Avaliação encontrada' })
  get(@Query('id') id: string) {
    return this.reviewService.findOne(id);
  }

  @Post('create')
  @ApiOperation({
    summary: 'Criar avaliação',
    description:
      'Publica evento Kafka (review-created) e dispara SSE para o dashboard',
  })
  @ApiCreatedResponse({ description: 'Avaliação criada' })
  create(@Body() dto: CreateReviewDto) {
    return this.reviewService.create(dto);
  }

  @Put('update')
  @ApiOperation({ summary: 'Atualizar avaliação' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Avaliação atualizada' })
  update(@Query('id') id: string, @Body() dto: UpdateReviewDto) {
    return this.reviewService.update(id, dto);
  }

  @Delete('delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover avaliação' })
  @ApiQuery({ name: 'id', type: String })
  @ApiNoContentResponse({ description: 'Avaliação removida' })
  remove(@Query('id') id: string) {
    return this.reviewService.remove(id);
  }

  @Sse('events')
  @SkipThrottle() // Conexão SSE de longa duração — throttle não se aplica
  @ApiOperation({
    summary: 'Stream SSE de novas avaliações',
    description:
      'Conectar via EventSource. Emite evento "review-created" a cada nova avaliação e heartbeat a cada 15s.',
  })
  events(): Observable<SseEvent> {
    return this.reviewSseService.getStream();
  }
}
