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
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('category')
@ApiCookieAuth('access_token')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Public()
  @Get('list')
  @ApiOperation({ summary: 'Listar todas as categorias' })
  @ApiOkResponse({ description: 'Lista de categorias (cache 5 min)' })
  list() {
    return this.categoryService.findAll();
  }

  @Public()
  @Get('get')
  @ApiOperation({ summary: 'Buscar categoria por ID' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Categoria encontrada' })
  get(@Query('id') id: string) {
    return this.categoryService.findOne(id);
  }

  @Post('create')
  @ApiOperation({ summary: 'Criar nova categoria' })
  @ApiCreatedResponse({ description: 'Categoria criada' })
  create(@Body() dto: CreateCategoryDto) {
    return this.categoryService.create(dto);
  }

  @Put('update')
  @ApiOperation({ summary: 'Atualizar categoria' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Categoria atualizada' })
  update(@Query('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoryService.update(id, dto);
  }

  @Delete('delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover categoria' })
  @ApiQuery({ name: 'id', type: String })
  @ApiNoContentResponse({ description: 'Categoria removida' })
  remove(@Query('id') id: string) {
    return this.categoryService.remove(id);
  }
}
