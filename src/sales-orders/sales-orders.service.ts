import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, Prisma, SalesOrderStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { canTransitionStatus } from './status-flow';
import { CreateSalesOrderDto } from './dto/create-sales-order.dto';
import { FindSalesOrdersDto } from './dto/find-sales-orders.dto';
import { ScheduleSalesOrderDto } from './dto/schedule-sales-order.dto';

const orderInclude = {
  client: true,
  transportType: true,
  items: { include: { item: true } },
  auditEvents: { orderBy: { createdAt: 'desc' as const } },
};

@Injectable()
export class SalesOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateSalesOrderDto) {
    const client = await this.prisma.client.findUnique({
      where: { id: dto.clientId },
      include: { authorizedTypes: true },
    });
    if (!client) {
      throw new NotFoundException('Cliente nao encontrado.');
    }

    const transportIsAuthorized = client.authorizedTypes.some(
      (transportType) => transportType.id === dto.transportTypeId,
    );
    if (!transportIsAuthorized) {
      throw new BadRequestException(
        'Tipo de transporte nao autorizado para o cliente.',
      );
    }

    const itemIds = dto.items.map((item) => item.itemId);
    const existingItems = await this.prisma.item.findMany({
      where: { id: { in: itemIds } },
      select: { id: true },
    });
    if (existingItems.length !== new Set(itemIds).size) {
      throw new BadRequestException('Todos os itens devem estar cadastrados.');
    }

    return this.prisma.$transaction(async (tx) => {
      const salesOrder = await tx.salesOrder.create({
        data: {
          clientId: dto.clientId,
          transportTypeId: dto.transportTypeId,
          items: {
            create: dto.items.map((item) => ({
              itemId: item.itemId,
              quantity: new Prisma.Decimal(item.quantity),
            })),
          },
        },
        include: orderInclude,
      });

      await this.auditService.register(
        {
          action: AuditAction.SALES_ORDER_CREATED,
          entity: 'SalesOrder',
          entityId: salesOrder.id,
          nextData: this.toAuditData({
            id: salesOrder.id,
            status: salesOrder.status,
            clientId: salesOrder.clientId,
            transportTypeId: salesOrder.transportTypeId,
          }),
          salesOrderId: salesOrder.id,
        },
        tx,
      );

      return salesOrder;
    });
  }

  findAll(filters: FindSalesOrdersDto) {
    return this.prisma.salesOrder.findMany({
      where: {
        status: filters.status,
        clientId: filters.clientId,
        transportTypeId: filters.transportTypeId,
        createdAt:
          filters.from || filters.to
            ? { gte: this.optionalDate(filters.from), lte: this.optionalDate(filters.to) }
            : undefined,
      },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id },
      include: orderInclude,
    });
    if (!salesOrder) {
      throw new NotFoundException('Ordem de venda nao encontrada.');
    }
    return salesOrder;
  }

  async updateStatus(id: string, nextStatus: SalesOrderStatus) {
    const salesOrder = await this.findOne(id);
    if (!canTransitionStatus(salesOrder.status, nextStatus)) {
      throw new BadRequestException(
        `Transicao invalida: ${salesOrder.status} -> ${nextStatus}.`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.salesOrder.update({
        where: { id },
        data: { status: nextStatus },
        include: orderInclude,
      });
      await this.auditService.register(
        {
          action: AuditAction.STATUS_CHANGED,
          entity: 'SalesOrder',
          entityId: id,
          previousData: this.toAuditData({ status: salesOrder.status }),
          nextData: this.toAuditData({ status: nextStatus }),
          salesOrderId: id,
        },
        tx,
      );
      return updated;
    });
  }

  async schedule(id: string, dto: ScheduleSalesOrderDto) {
    const salesOrder = await this.findOne(id);
    const nextData = {
      deliveryDate: dto.deliveryDate,
      deliveryWindow: dto.deliveryWindow,
    };

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.salesOrder.update({
        where: { id },
        data: {
          deliveryDate: new Date(dto.deliveryDate),
          deliveryWindow: dto.deliveryWindow,
          scheduledAt: new Date(),
        },
        include: orderInclude,
      });
      await this.auditService.register(
        {
          action: AuditAction.SCHEDULE_CHANGED,
          entity: 'SalesOrder',
          entityId: id,
          previousData: this.toAuditData({
            deliveryDate: salesOrder.deliveryDate,
            deliveryWindow: salesOrder.deliveryWindow,
          }),
          nextData: this.toAuditData(nextData),
          salesOrderId: id,
        },
        tx,
      );
      return updated;
    });
  }

  async updateTransport(id: string, transportTypeId: string) {
    const salesOrder = await this.findOne(id);
    await this.ensureClientCanUseTransport(salesOrder.clientId, transportTypeId);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.salesOrder.update({
        where: { id },
        data: { transportTypeId },
        include: orderInclude,
      });
      await this.auditService.register(
        {
          action: AuditAction.TRANSPORT_CHANGED,
          entity: 'SalesOrder',
          entityId: id,
          previousData: this.toAuditData({
            transportTypeId: salesOrder.transportTypeId,
          }),
          nextData: this.toAuditData({ transportTypeId }),
          salesOrderId: id,
        },
        tx,
      );
      return updated;
    });
  }

  private async ensureClientCanUseTransport(
    clientId: string,
    transportTypeId: string,
  ) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
      include: { authorizedTypes: true },
    });
    if (!client?.authorizedTypes.some((type) => type.id === transportTypeId)) {
      throw new BadRequestException(
        'Tipo de transporte nao autorizado para o cliente.',
      );
    }
  }

  private optionalDate(value?: string) {
    return value ? new Date(value) : undefined;
  }

  private toAuditData(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }
}
