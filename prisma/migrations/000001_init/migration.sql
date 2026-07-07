CREATE TYPE "SalesOrderStatus" AS ENUM ('CRIADA', 'PLANEJADA', 'AGENDADA', 'EM_TRANSPORTE', 'ENTREGUE');
CREATE TYPE "AuditAction" AS ENUM ('SALES_ORDER_CREATED', 'STATUS_CHANGED', 'SCHEDULE_CHANGED', 'TRANSPORT_CHANGED');

CREATE TABLE "Client" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "document" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TransportType" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TransportType_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Item" (
  "id" TEXT NOT NULL,
  "sku" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "unitOfMeasure" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SalesOrder" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "transportTypeId" TEXT NOT NULL,
  "status" "SalesOrderStatus" NOT NULL DEFAULT 'CRIADA',
  "deliveryDate" TIMESTAMP(3),
  "deliveryWindow" TEXT,
  "scheduledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SalesOrder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SalesOrderItem" (
  "id" TEXT NOT NULL,
  "salesOrderId" TEXT NOT NULL,
  "itemId" TEXT NOT NULL,
  "quantity" DECIMAL(12,3) NOT NULL,
  CONSTRAINT "SalesOrderItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditEvent" (
  "id" TEXT NOT NULL,
  "action" "AuditAction" NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "previousData" JSONB,
  "nextData" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "salesOrderId" TEXT,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "_AuthorizedTransports" (
  "A" TEXT NOT NULL,
  "B" TEXT NOT NULL
);

CREATE UNIQUE INDEX "Client_document_key" ON "Client"("document");
CREATE UNIQUE INDEX "TransportType_name_key" ON "TransportType"("name");
CREATE UNIQUE INDEX "Item_sku_key" ON "Item"("sku");
CREATE INDEX "SalesOrder_status_idx" ON "SalesOrder"("status");
CREATE INDEX "SalesOrder_clientId_idx" ON "SalesOrder"("clientId");
CREATE INDEX "SalesOrder_transportTypeId_idx" ON "SalesOrder"("transportTypeId");
CREATE INDEX "SalesOrder_createdAt_idx" ON "SalesOrder"("createdAt");
CREATE UNIQUE INDEX "SalesOrderItem_salesOrderId_itemId_key" ON "SalesOrderItem"("salesOrderId", "itemId");
CREATE INDEX "AuditEvent_entity_entityId_idx" ON "AuditEvent"("entity", "entityId");
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");
CREATE UNIQUE INDEX "_AuthorizedTransports_AB_unique" ON "_AuthorizedTransports"("A", "B");
CREATE INDEX "_AuthorizedTransports_B_index" ON "_AuthorizedTransports"("B");

ALTER TABLE "SalesOrder"
  ADD CONSTRAINT "SalesOrder_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SalesOrder"
  ADD CONSTRAINT "SalesOrder_transportTypeId_fkey"
  FOREIGN KEY ("transportTypeId") REFERENCES "TransportType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SalesOrderItem"
  ADD CONSTRAINT "SalesOrderItem_salesOrderId_fkey"
  FOREIGN KEY ("salesOrderId") REFERENCES "SalesOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SalesOrderItem"
  ADD CONSTRAINT "SalesOrderItem_itemId_fkey"
  FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AuditEvent"
  ADD CONSTRAINT "AuditEvent_salesOrderId_fkey"
  FOREIGN KEY ("salesOrderId") REFERENCES "SalesOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "_AuthorizedTransports"
  ADD CONSTRAINT "_AuthorizedTransports_A_fkey"
  FOREIGN KEY ("A") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_AuthorizedTransports"
  ADD CONSTRAINT "_AuthorizedTransports_B_fkey"
  FOREIGN KEY ("B") REFERENCES "TransportType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
