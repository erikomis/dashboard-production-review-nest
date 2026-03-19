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
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('production')
@ApiCookieAuth('access_token')
@Controller('production')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Public()
  @Get('list')
  @ApiOperation({ summary: 'Listar produtos paginados' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'size', required: false, type: Number, example: 10 })
  @ApiOkResponse({
    description: 'Página de produtos (cache 5 min por page+size)',
  })
  list(@Query('page') page = '0', @Query('size') size = '10') {
    return this.productService.findAll(Number(page), Number(size));
  }

  @Public()
  @Get('get')
  @ApiOperation({ summary: 'Buscar produto por ID' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Produto encontrado' })
  get(@Query('id') id: string) {
    return this.productService.findOne(id);
  }

  @Post('create')
  @ApiOperation({
    summary: 'Criar novo produto',
    description: 'Slug gerado automaticamente a partir do nome',
  })
  @ApiCreatedResponse({ description: 'Produto criado' })
  create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Put('update')
  @ApiOperation({ summary: 'Atualizar produto' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Produto atualizado' })
  update(@Query('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productService.update(id, dto);
  }

  @Delete('delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover produto' })
  @ApiQuery({ name: 'id', type: String })
  @ApiNoContentResponse({ description: 'Produto removido' })
  remove(@Query('id') id: string) {
    return this.productService.remove(id);
  }
}
