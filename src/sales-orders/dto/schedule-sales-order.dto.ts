import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsString } from 'class-validator';

export class ScheduleSalesOrderDto {
  @ApiProperty({ example: '2026-07-10T10:00:00.000Z' })
  @IsDateString()
  deliveryDate: string;

  @ApiProperty({ example: '08:00-12:00' })
  @IsString()
  deliveryWindow: string;
}
