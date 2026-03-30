import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContentPiece } from './content-piece.entity';
import { CreateContentPieceDto } from './dto/create-content-piece.dto';
import { UpdateContentPieceDto } from './dto/update-content-piece.dto';

@Injectable()
export class ContentService {
  constructor(@InjectRepository(ContentPiece) private repo: Repository<ContentPiece>) {}

  findAll(month?: string) {
    const where: any = {};
    if (month) where.month = month;
    return this.repo.find({ where, order: { name: 'ASC' } });
  }

  async findOne(id: string) {
    const cp = await this.repo.findOne({ where: { id } });
    if (!cp) throw new NotFoundException(`ContentPiece ${id} not found`);
    return cp;
  }

  create(dto: CreateContentPieceDto) { return this.repo.save(this.repo.create(dto)); }

  async update(id: string, dto: UpdateContentPieceDto) {
    const cp = await this.findOne(id);
    Object.assign(cp, dto);
    return this.repo.save(cp);
  }

  async remove(id: string) {
    const cp = await this.findOne(id);
    return this.repo.remove(cp);
  }
}
