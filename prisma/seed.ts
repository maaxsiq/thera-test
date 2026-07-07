import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const caminhao = await prisma.transportType.upsert({
    where: { name: 'Caminhao' },
    update: {},
    create: { name: 'Caminhao', description: 'Modal rodoviario leve' },
  });

  const carreta = await prisma.transportType.upsert({
    where: { name: 'Carreta' },
    update: {},
    create: { name: 'Carreta', description: 'Modal rodoviario pesado' },
  });

  await prisma.item.upsert({
    where: { sku: 'SKU-001' },
    update: {},
    create: {
      sku: 'SKU-001',
      name: 'Bobina de aco',
      unitOfMeasure: 'UN',
    },
  });

  await prisma.item.upsert({
    where: { sku: 'SKU-002' },
    update: {},
    create: {
      sku: 'SKU-002',
      name: 'Chapa laminada',
      unitOfMeasure: 'UN',
    },
  });

  await prisma.client.upsert({
    where: { document: '12345678000190' },
    update: {
      authorizedTypes: {
        set: [{ id: caminhao.id }, { id: carreta.id }],
      },
    },
    create: {
      name: 'Industria Alfa',
      document: '12345678000190',
      authorizedTypes: {
        connect: [{ id: caminhao.id }, { id: carreta.id }],
      },
    },
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });
