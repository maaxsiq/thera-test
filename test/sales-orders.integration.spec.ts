import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Sales orders API', () => {
  let app: INestApplication;

  const prisma = {
    client: {
      findUnique: jest.fn(),
    },
    item: {
      findMany: jest.fn(),
    },
    auditEvent: {
      findMany: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('retorna 400 ao criar OV com transporte nao autorizado para o cliente', async () => {
    prisma.client.findUnique.mockResolvedValue({
      id: '9eb5ab11-47c3-4337-b420-109d699be7dd',
      authorizedTypes: [],
    });

    await request(app.getHttpServer())
      .post('/sales-orders')
      .send({
        clientId: '9eb5ab11-47c3-4337-b420-109d699be7dd',
        transportTypeId: '5bdc189e-3ba7-45ec-b92d-03b98b123a6d',
        items: [
          {
            itemId: 'c949dd98-880d-4b73-9d73-0f4d8293fba7',
            quantity: 1,
          },
        ],
      })
      .expect(400);
  });

  it('retorna 400 quando a OV e enviada sem itens', async () => {
    await request(app.getHttpServer())
      .post('/sales-orders')
      .send({
        clientId: '9eb5ab11-47c3-4337-b420-109d699be7dd',
        transportTypeId: '5bdc189e-3ba7-45ec-b92d-03b98b123a6d',
        items: [],
      })
      .expect(400);
  });
});
