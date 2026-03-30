import { Controller, Get, Post, Body, Param, Patch, Delete, Query } from '@nestjs/common';
import { ScheduleService } from './schedule.service';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { UpdateAssignmentDto } from './dto/update-assignment.dto';

@Controller('schedule')
export class ScheduleController {
  constructor(private readonly service: ScheduleService) {}

  @Get() findAll(@Query('month') month?: string) { return this.service.findAll(month); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() create(@Body() dto: CreateAssignmentDto) { return this.service.create(dto); }
  @Post('upsert') upsert(@Body() dto: CreateAssignmentDto) { return this.service.upsert(dto); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateAssignmentDto) { return this.service.update(id, dto); }
  @Delete(':id') remove(@Param('id') id: string) { return this.service.remove(id); }
  @Get('usage/:month') getUsage(@Param('month') month: string) { return this.service.getContentUsageCounts(month); }
}
