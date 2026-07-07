import { Module } from '@nestjs/common';
import { AuditModule } from './audit/audit.module';
import { ClientsModule } from './clients/clients.module';
import { ItemsModule } from './items/items.module';
import { LoggingModule } from './common/logging/logging.module';
import { PrismaModule } from './prisma/prisma.module';
import { SalesOrdersModule } from './sales-orders/sales-orders.module';
import { TransportTypesModule } from './transport-types/transport-types.module';

@Module({
  imports: [
    PrismaModule,
    LoggingModule,
    AuditModule,
    ClientsModule,
    TransportTypesModule,
    ItemsModule,
    SalesOrdersModule,
  ],
})
export class AppModule {}
