import { BadRequestException } from '@nestjs/common';
import { AuditAction, SalesOrderStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { SalesOrdersService } from './sales-orders.service';

describe('SalesOrdersService', () => {
  const prisma = {
    client: {
      findUnique: jest.fn(),
    },
    item: {
      findMany: jest.fn(),
    },
    salesOrder: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  } as unknown as PrismaService;

  const audit = {
    register: jest.fn(),
  } as unknown as AuditService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejeita transicao de status fora da sequencia esperada', async () => {
    jest.spyOn(prisma.salesOrder, 'findUnique').mockResolvedValue({
      id: 'order-1',
      status: SalesOrderStatus.CRIADA,
    } as never);

    const service = new SalesOrdersService(prisma, audit);

    await expect(
      service.updateStatus('order-1', SalesOrderStatus.AGENDADA),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejeita criacao quando algum item informado nao existe', async () => {
    jest.spyOn(prisma.client, 'findUnique').mockResolvedValue({
      id: 'client-1',
      authorizedTypes: [{ id: 'transport-1' }],
    } as never);
    jest.spyOn(prisma.item, 'findMany').mockResolvedValue([{ id: 'item-1' }] as never);

    const service = new SalesOrdersService(prisma, audit);

    await expect(
      service.create({
        clientId: 'client-1',
        transportTypeId: 'transport-1',
        items: [
          { itemId: 'item-1', quantity: 1 },
          { itemId: 'missing-item', quantity: 1 },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('registra auditoria ao alterar agendamento', async () => {
    const tx = {
      salesOrder: {
        update: jest.fn().mockResolvedValue({
          id: 'order-1',
          deliveryWindow: '13:00-17:00',
        }),
      },
      auditEvent: {
        create: jest.fn(),
      },
    };
    jest.spyOn(prisma.salesOrder, 'findUnique').mockResolvedValue({
      id: 'order-1',
      deliveryDate: null,
      deliveryWindow: null,
    } as never);
    jest
      .spyOn(prisma, '$transaction')
      .mockImplementation(async (callback) => callback(tx as never) as never);

    const service = new SalesOrdersService(prisma, audit);

    await service.schedule('order-1', {
      deliveryDate: '2026-07-20T13:00:00.000Z',
      deliveryWindow: '13:00-17:00',
    });

    expect(audit.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.SCHEDULE_CHANGED,
        entity: 'SalesOrder',
        entityId: 'order-1',
        salesOrderId: 'order-1',
      }),
      tx,
    );
  });
});
