import { IsString, IsEnum, IsOptional, IsDateString } from 'class-validator';
import { Platform, PostStatus } from '../post.entity';

export class CreatePostDto {
  @IsString()
  customerId: string;

  @IsEnum(Platform)
  platform: Platform;

  @IsString()
  content: string;

  @IsEnum(PostStatus)
  @IsOptional()
  status?: PostStatus;

  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @IsDateString()
  @IsOptional()
  postedAt?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
