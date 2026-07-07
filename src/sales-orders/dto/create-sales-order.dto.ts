import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsPositive,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSalesOrderItemDto {
  @IsUUID('4')
  itemId: string;

  @IsNumber()
  @IsPositive()
  quantity: number;
}

export class CreateSalesOrderDto {
  @ApiProperty()
  @IsUUID('4')
  clientId: string;

  @ApiProperty()
  @IsUUID('4')
  transportTypeId: string;

  @ApiProperty({ type: [CreateSalesOrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateSalesOrderItemDto)
  items: CreateSalesOrderItemDto[];
}
