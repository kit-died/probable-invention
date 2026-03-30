import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as ExcelJS from 'exceljs';
import { Post, Platform, PostStatus } from '../posts/post.entity';
import { Customer } from '../customers/customer.entity';
import { PostsService } from '../posts/posts.service';
import { CustomersService } from '../customers/customers.service';

@Injectable()
export class ExcelService {
  constructor(
    @InjectRepository(Post) private postRepo: Repository<Post>,
    @InjectRepository(Customer) private customerRepo: Repository<Customer>,
    private postsService: PostsService,
    private customersService: CustomersService,
  ) {}

  async exportToBuffer(customerId?: string): Promise<Buffer> {
    const posts = await this.postsService.findAll(customerId ? { customerId } : {});
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Social Media Schedule');

    sheet.columns = [
      { header: 'Customer', key: 'customer', width: 20 },
      { header: 'Platform', key: 'platform', width: 15 },
      { header: 'Content', key: 'content', width: 50 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Scheduled Date', key: 'scheduledAt', width: 20 },
      { header: 'Posted Date', key: 'postedAt', width: 20 },
      { header: 'Notes', key: 'notes', width: 30 },
    ];

    // Style header row
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };

    for (const post of posts) {
      sheet.addRow({
        customer: post.customer?.name ?? '',
        platform: post.platform,
        content: post.content,
        status: post.status,
        scheduledAt: post.scheduledAt ? new Date(post.scheduledAt).toISOString() : '',
        postedAt: post.postedAt ? new Date(post.postedAt).toISOString() : '',
        notes: post.notes ?? '',
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async importFromBuffer(buffer: Buffer): Promise<{ created: number; errors: string[] }> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) throw new BadRequestException('No worksheet found in uploaded file');

    const errors: string[] = [];
    const postsToCreate: Array<{
      customerName: string;
      platform: string;
      content: string;
      status: string;
      scheduledAt: unknown;
      postedAt: unknown;
      notes: string | null;
    }> = [];

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // skip header
      const values = row.values as unknown[];
      const [, customerName, platform, content, status, scheduledAt, postedAt, notes] = values;
      if (!customerName || !platform || !content) {
        errors.push(`Row ${rowNumber}: missing required fields (Customer, Platform, Content)`);
        return;
      }
      postsToCreate.push({
        customerName: String(customerName),
        platform: String(platform).toLowerCase(),
        content: String(content),
        status: String(status || 'draft').toLowerCase(),
        scheduledAt: scheduledAt || null,
        postedAt: postedAt || null,
        notes: notes ? String(notes) : null,
      });
    });

    let created = 0;
    for (const p of postsToCreate) {
      let customer = await this.customerRepo.findOne({ where: { name: p.customerName } });
      if (!customer) {
        customer = await this.customerRepo.save(this.customerRepo.create({ name: p.customerName }));
      }
      const validPlatforms = Object.values(Platform) as string[];
      const validStatuses = Object.values(PostStatus) as string[];
      if (!validPlatforms.includes(p.platform)) {
        errors.push(`Invalid platform "${p.platform}", must be one of: ${validPlatforms.join(', ')}`);
        continue;
      }
      if (!validStatuses.includes(p.status)) {
        errors.push(`Invalid status "${p.status}", must be one of: ${validStatuses.join(', ')}`);
        continue;
      }
      let scheduledAtIso: string | undefined;
      let postedAtIso: string | undefined;
      if (p.scheduledAt) {
        const d = new Date(p.scheduledAt as string);
        if (isNaN(d.getTime())) {
          errors.push(`Invalid scheduledAt date "${p.scheduledAt}" for customer "${p.customerName}"`);
          continue;
        }
        scheduledAtIso = d.toISOString();
      }
      if (p.postedAt) {
        const d = new Date(p.postedAt as string);
        if (isNaN(d.getTime())) {
          errors.push(`Invalid postedAt date "${p.postedAt}" for customer "${p.customerName}"`);
          continue;
        }
        postedAtIso = d.toISOString();
      }
      await this.postsService.create({
        customerId: customer.id,
        platform: p.platform as Platform,
        content: p.content,
        status: p.status as PostStatus,
        scheduledAt: scheduledAtIso,
        postedAt: postedAtIso,
        notes: p.notes ?? undefined,
      });
      created++;
    }

    return { created, errors };
  }
}
