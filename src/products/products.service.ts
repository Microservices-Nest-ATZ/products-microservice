import { HttpStatus, Injectable } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class ProductsService {

  constructor(private readonly prisma: PrismaService) {
  }

  create(createProductDto: CreateProductDto) {

    return this.prisma.product.create({
      data: createProductDto
    });
  }

  async findAll(paginationDto: PaginationDto) {

    const { limit = 5, page = 1 } = paginationDto;

    const totalItems = await this.prisma.product.count({ where: { available: true } });

    const totalPages = Math.ceil(totalItems / limit);

    return {
      data: await this.prisma.product.findMany({
        where: {
          available: true
        },
        take: limit,
        skip: (page - 1) * limit,
      }),
      pagination: {
        page: page,
        pageSize: limit,
        totalPages: totalPages,
        totalItems: totalItems,
      }
    }
  }

  async findOne(id: number) {

    const product = await this.prisma.product.findFirst({
      where: { id: id, available: true }
    });

    if (!product) {
      throw new RpcException({
        message: 'Product not found',
        statusCode: HttpStatus.BAD_REQUEST
      });
    }

    return product;
  }

  async update(id: number, updateProductDto: UpdateProductDto) {

    const { name, price } = await this.findOne(id);

    const { id: _, ...data } = updateProductDto;

    if (Object.keys(data).length === 0) {
      return { name, price };
    }

    return await this.prisma.product.update({
      where: { id },
      data: data
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return await this.prisma.product.update({
      where: { id },
      data: {
        available: false
      }
    });
  }

  async validateProduct(ids: number[]) {

    ids = Array.from(new Set(ids));

    const products = await this.prisma.product.findMany({
      where: {
        id: {
          in: ids
        }
      }
    });

    if (products.length !== ids.length) {
      throw new RpcException({
        message: `Products not found`,
        statusCode: HttpStatus.BAD_REQUEST
      });
    }

    return products;

  }

}
