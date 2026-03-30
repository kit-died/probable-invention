import { IsString, IsOptional } from 'class-validator';

export class CreateContentPieceDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsString()
  @IsOptional()
  month?: string;
}
