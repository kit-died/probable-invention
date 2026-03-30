import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WeeklyAssignment, AssignmentStatus } from './weekly-assignment.entity';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { UpdateAssignmentDto } from './dto/update-assignment.dto';

@Injectable()
export class ScheduleService {
  constructor(@InjectRepository(WeeklyAssignment) private repo: Repository<WeeklyAssignment>) {}

  findAll(month?: string) {
    const qb = this.repo.createQueryBuilder('a')
      .leftJoinAndSelect('a.agent', 'agent')
      .leftJoinAndSelect('a.contentPiece', 'contentPiece')
      .orderBy('a.weekNumber', 'ASC')
      .addOrderBy('agent.name', 'ASC');
    if (month) qb.where('a.month = :month', { month });
    return qb.getMany();
  }

  async findOne(id: string) {
    const a = await this.repo.findOne({ where: { id }, relations: ['agent', 'contentPiece'] });
    if (!a) throw new NotFoundException(`Assignment ${id} not found`);
    return a;
  }

  create(dto: CreateAssignmentDto) { return this.repo.save(this.repo.create(dto)); }

  async upsert(dto: CreateAssignmentDto) {
    const existing = await this.repo.findOne({
      where: { month: dto.month, weekNumber: dto.weekNumber, agentId: dto.agentId },
    });
    if (existing) {
      Object.assign(existing, dto);
      return this.repo.save(existing);
    }
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: string, dto: UpdateAssignmentDto) {
    const a = await this.findOne(id);
    Object.assign(a, dto);
    return this.repo.save(a);
  }

  async remove(id: string) {
    const a = await this.findOne(id);
    return this.repo.remove(a);
  }

  async getContentUsageCounts(month: string): Promise<Record<string, number>> {
    const rows = await this.repo.createQueryBuilder('a')
      .select('a.contentPieceId', 'contentPieceId')
      .addSelect('COUNT(*)', 'count')
      .where('a.month = :month', { month })
      .andWhere('a.contentPieceId IS NOT NULL')
      .groupBy('a.contentPieceId')
      .getRawMany();
    return Object.fromEntries(rows.map(r => [r.contentPieceId, parseInt(r.count)]));
  }
}
