import { ApiProperty } from '@nestjs/swagger';
import { SalesOrderStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateStatusDto {
  @ApiProperty({ enum: SalesOrderStatus })
  @IsEnum(SalesOrderStatus)
  status: SalesOrderStatus;
}
