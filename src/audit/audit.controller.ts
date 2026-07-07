import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuditService } from './audit.service';

@ApiTags('audit')
@Controller('audit-events')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  list(@Query('entity') entity?: string, @Query('entityId') entityId?: string) {
    return this.auditService.list(entity, entityId);
  }
}
