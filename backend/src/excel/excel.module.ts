import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post } from '../posts/post.entity';
import { Customer } from '../customers/customer.entity';
import { ExcelService } from './excel.service';
import { ExcelController } from './excel.controller';
import { PostsModule } from '../posts/posts.module';
import { CustomersModule } from '../customers/customers.module';

@Module({
  imports: [TypeOrmModule.forFeature([Post, Customer]), PostsModule, CustomersModule],
  providers: [ExcelService],
  controllers: [ExcelController],
})
export class ExcelModule {}
