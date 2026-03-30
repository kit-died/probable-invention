import { Controller, Get, Post, Body, Param, Patch, Delete, Query } from '@nestjs/common';
import { ContentService } from './content.service';
import { CreateContentPieceDto } from './dto/create-content-piece.dto';
import { UpdateContentPieceDto } from './dto/update-content-piece.dto';

@Controller('content')
export class ContentController {
  constructor(private readonly service: ContentService) {}

  @Get() findAll(@Query('month') month?: string) { return this.service.findAll(month); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() create(@Body() dto: CreateContentPieceDto) { return this.service.create(dto); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateContentPieceDto) { return this.service.update(id, dto); }
  @Delete(':id') remove(@Param('id') id: string) { return this.service.remove(id); }
}
