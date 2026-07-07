import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateClientDto) {
    return this.prisma.client.create({
      data: {
        name: dto.name,
        document: dto.document,
        authorizedTypes: {
          connect: dto.authorizedTransportTypeIds?.map((id) => ({ id })) ?? [],
        },
      },
      include: { authorizedTypes: true },
    });
  }

  findAll() {
    return this.prisma.client.findMany({
      include: { authorizedTypes: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: { authorizedTypes: true },
    });
    if (!client) {
      throw new NotFoundException('Cliente nao encontrado.');
    }
    return client;
  }

  async update(id: string, dto: UpdateClientDto) {
    await this.findOne(id);
    return this.prisma.client.update({
      where: { id },
      data: {
        name: dto.name,
        document: dto.document,
        authorizedTypes: dto.authorizedTransportTypeIds
          ? { set: dto.authorizedTransportTypeIds.map((typeId) => ({ id: typeId })) }
          : undefined,
      },
      include: { authorizedTypes: true },
    });
  }
}
