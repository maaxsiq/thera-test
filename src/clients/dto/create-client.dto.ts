import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateClientDto {
  @ApiProperty({ example: 'Industria Alfa' })
  @IsString()
  name: string;

  @ApiProperty({ example: '12345678000190' })
  @IsString()
  document: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  authorizedTransportTypeIds?: string[];
}
