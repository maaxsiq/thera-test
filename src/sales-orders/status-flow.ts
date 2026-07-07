import { SalesOrderStatus } from '@prisma/client';

export const STATUS_SEQUENCE: SalesOrderStatus[] = [
  SalesOrderStatus.CRIADA,
  SalesOrderStatus.PLANEJADA,
  SalesOrderStatus.AGENDADA,
  SalesOrderStatus.EM_TRANSPORTE,
  SalesOrderStatus.ENTREGUE,
];

export function canTransitionStatus(
  current: SalesOrderStatus,
  next: SalesOrderStatus,
): boolean {
  return STATUS_SEQUENCE.indexOf(next) === STATUS_SEQUENCE.indexOf(current) + 1;
}
