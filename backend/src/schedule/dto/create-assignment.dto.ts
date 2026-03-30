import { IsString, IsNumber, IsOptional, IsEnum } from 'class-validator';
import { AssignmentStatus } from '../weekly-assignment.entity';

export class CreateAssignmentDto {
  @IsString()
  month: string;

  @IsNumber()
  weekNumber: number;

  @IsString()
  weekLabel: string;

  @IsString()
  @IsOptional()
  weekDateRange?: string;

  @IsString()
  agentId: string;

  @IsString()
  @IsOptional()
  contentPieceId?: string;

  @IsEnum(AssignmentStatus)
  @IsOptional()
  status?: AssignmentStatus;
}
