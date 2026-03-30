import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentsModule } from './agents/agents.module';
import { ContentModule } from './content/content.module';
import { ScheduleModule } from './schedule/schedule.module';
import { ExcelModule } from './excel/excel.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: 'data/social_planner.db',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true,
    }),
    AgentsModule,
    ContentModule,
    ScheduleModule,
    ExcelModule,
  ],
})
export class AppModule {}
