import { IsString, IsOptional, IsArray } from 'class-validator';

export class CreateCustomerDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @IsOptional()
  socialAccounts?: Array<{ platform: string; handle: string }>;
}
