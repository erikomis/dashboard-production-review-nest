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
import { SubCategoryService } from './sub-category.service';
import { CreateSubCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('sub-category')
@ApiCookieAuth('access_token')
@Controller('sub-category')
export class SubCategoryController {
  constructor(private readonly subCategoryService: SubCategoryService) {}

  @Public()
  @Get('list')
  @ApiOperation({ summary: 'Listar todas as sub-categorias' })
  @ApiOkResponse({ description: 'Lista de sub-categorias com categoria pai (cache 5 min)' })
  list() {
    return this.subCategoryService.findAll();
  }

  @Public()
  @Get('get')
  @ApiOperation({ summary: 'Buscar sub-categoria por ID' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Sub-categoria encontrada' })
  get(@Query('id') id: string) {
    return this.subCategoryService.findOne(id);
  }

  @Post('create')
  @ApiOperation({ summary: 'Criar nova sub-categoria' })
  @ApiCreatedResponse({ description: 'Sub-categoria criada' })
  create(@Body() dto: CreateSubCategoryDto) {
    return this.subCategoryService.create(dto);
  }

  @Put('update')
  @ApiOperation({ summary: 'Atualizar sub-categoria' })
  @ApiQuery({ name: 'id', type: String })
  @ApiOkResponse({ description: 'Sub-categoria atualizada' })
  update(@Query('id') id: string, @Body() dto: UpdateSubCategoryDto) {
    return this.subCategoryService.update(id, dto);
  }

  @Delete('delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover sub-categoria' })
  @ApiQuery({ name: 'id', type: String })
  @ApiNoContentResponse({ description: 'Sub-categoria removida' })
  remove(@Query('id') id: string) {
    return this.subCategoryService.remove(id);
  }
}
