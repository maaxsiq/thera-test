import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateItemDto {
  @ApiProperty({ example: 'SKU-001' })
  @IsString()
  sku: string;

  @ApiProperty({ example: 'Bobina de aco' })
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'UN' })
  @IsString()
  unitOfMeasure: string;
}
