import { Injectable } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type AuditInput = {
  action: AuditAction;
  entity: string;
  entityId: string;
  previousData?: Prisma.InputJsonValue;
  nextData?: Prisma.InputJsonValue;
  salesOrderId?: string;
};

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  register(event: AuditInput, tx: Prisma.TransactionClient = this.prisma) {
    return tx.auditEvent.create({
      data: {
        action: event.action,
        entity: event.entity,
        entityId: event.entityId,
        previousData: event.previousData ?? Prisma.JsonNull,
        nextData: event.nextData ?? Prisma.JsonNull,
        salesOrderId: event.salesOrderId,
      },
    });
  }

  list(entity?: string, entityId?: string) {
    return this.prisma.auditEvent.findMany({
      where: {
        entity,
        entityId,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
