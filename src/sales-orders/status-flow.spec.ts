import { SalesOrderStatus } from '@prisma/client';
import { canTransitionStatus } from './status-flow';

describe('canTransitionStatus', () => {
  it('permite apenas o proximo status do fluxo operacional', () => {
    expect(
      canTransitionStatus(SalesOrderStatus.CRIADA, SalesOrderStatus.PLANEJADA),
    ).toBe(true);
    expect(
      canTransitionStatus(SalesOrderStatus.CRIADA, SalesOrderStatus.AGENDADA),
    ).toBe(false);
  });
});
