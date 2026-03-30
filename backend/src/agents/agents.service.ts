import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agent } from './agent.entity';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';

@Injectable()
export class AgentsService {
  constructor(@InjectRepository(Agent) private repo: Repository<Agent>) {}

  findAll() { return this.repo.find({ order: { name: 'ASC' } }); }

  async findOne(id: string) {
    const agent = await this.repo.findOne({ where: { id } });
    if (!agent) throw new NotFoundException(`Agent ${id} not found`);
    return agent;
  }

  create(dto: CreateAgentDto) { return this.repo.save(this.repo.create(dto)); }

  async update(id: string, dto: UpdateAgentDto) {
    const agent = await this.findOne(id);
    Object.assign(agent, dto);
    return this.repo.save(agent);
  }

  async remove(id: string) {
    const agent = await this.findOne(id);
    return this.repo.remove(agent);
  }
}
