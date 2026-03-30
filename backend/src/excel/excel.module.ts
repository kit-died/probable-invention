import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agent } from '../agents/agent.entity';
import { ContentPiece } from '../content/content-piece.entity';
import { WeeklyAssignment } from '../schedule/weekly-assignment.entity';
import { ExcelService } from './excel.service';
import { ExcelController } from './excel.controller';
import { AgentsModule } from '../agents/agents.module';
import { ContentModule } from '../content/content.module';
import { ScheduleModule } from '../schedule/schedule.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agent, ContentPiece, WeeklyAssignment]),
    AgentsModule,
    ContentModule,
    ScheduleModule,
  ],
  providers: [ExcelService],
  controllers: [ExcelController],
})
export class ExcelModule {}
