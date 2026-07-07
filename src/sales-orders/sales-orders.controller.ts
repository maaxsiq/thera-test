import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateSalesOrderDto } from './dto/create-sales-order.dto';
import { FindSalesOrdersDto } from './dto/find-sales-orders.dto';
import { ScheduleSalesOrderDto } from './dto/schedule-sales-order.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { UpdateTransportDto } from './dto/update-transport.dto';
import { SalesOrdersService } from './sales-orders.service';

@ApiTags('sales-orders')
@Controller('sales-orders')
export class SalesOrdersController {
  constructor(private readonly salesOrdersService: SalesOrdersService) {}

  @Post()
  create(@Body() dto: CreateSalesOrderDto) {
    return this.salesOrdersService.create(dto);
  }

  @Get()
  findAll(@Query() filters: FindSalesOrdersDto) {
    return this.salesOrdersService.findAll(filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.salesOrdersService.findOne(id);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto) {
    return this.salesOrdersService.updateStatus(id, dto.status);
  }

  @Patch(':id/schedule')
  schedule(@Param('id') id: string, @Body() dto: ScheduleSalesOrderDto) {
    return this.salesOrdersService.schedule(id, dto);
  }

  @Patch(':id/transport')
  updateTransport(@Param('id') id: string, @Body() dto: UpdateTransportDto) {
    return this.salesOrdersService.updateTransport(id, dto.transportTypeId);
  }
}
