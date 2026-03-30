import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post, PostStatus, Platform } from './post.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private repo: Repository<Post>,
  ) {}

  findAll(filters?: { customerId?: string; status?: PostStatus; platform?: Platform }) {
    const qb = this.repo.createQueryBuilder('post')
      .leftJoinAndSelect('post.customer', 'customer')
      .orderBy('post.scheduledAt', 'ASC');
    if (filters?.customerId) qb.andWhere('post.customerId = :cid', { cid: filters.customerId });
    if (filters?.status) qb.andWhere('post.status = :status', { status: filters.status });
    if (filters?.platform) qb.andWhere('post.platform = :platform', { platform: filters.platform });
    return qb.getMany();
  }

  async findOne(id: string) {
    const post = await this.repo.findOne({ where: { id }, relations: ['customer'] });
    if (!post) throw new NotFoundException(`Post ${id} not found`);
    return post;
  }

  create(dto: CreatePostDto) {
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: string, dto: UpdatePostDto) {
    const post = await this.findOne(id);
    Object.assign(post, dto);
    return this.repo.save(post);
  }

  async remove(id: string) {
    const post = await this.findOne(id);
    return this.repo.remove(post);
  }

  async createMany(posts: CreatePostDto[]) {
    return this.repo.save(this.repo.create(posts));
  }
}
