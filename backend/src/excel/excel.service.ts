import { Injectable, BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { AgentsService } from '../agents/agents.service';
import { ContentService } from '../content/content.service';
import { ScheduleService } from '../schedule/schedule.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agent } from '../agents/agent.entity';
import { ContentPiece } from '../content/content-piece.entity';
import { WeeklyAssignment, AssignmentStatus } from '../schedule/weekly-assignment.entity';

// Status → background ARGB color
const STATUS_BG: Record<string, string> = {
  posted: 'FFD1E7DD',       // green tint
  downloaded: 'FFCFE2FF',   // blue tint
  planned: 'FFFFF3CD',      // yellow tint
  unplanned: 'FFF8D7DA',    // red tint
  not_assigned: 'FFEEEEEE', // gray
};

// Status → font color ARGB
const STATUS_FONT: Record<string, string> = {
  posted: 'FF0A3622',
  downloaded: 'FF084298',
  planned: 'FF664D03',
  unplanned: 'FF842029',
  not_assigned: 'FF495057',
};

// Past week bg
const PAST_BG = 'FFD6D6D6';
// Current week bg
const CURRENT_BG = 'FFFFF9C4';
// Future week bg
const FUTURE_BG = 'FFE3F2FD';

@Injectable()
export class ExcelService {
  constructor(
    private agentsService: AgentsService,
    private contentService: ContentService,
    private scheduleService: ScheduleService,
    @InjectRepository(Agent) private agentRepo: Repository<Agent>,
    @InjectRepository(ContentPiece) private contentRepo: Repository<ContentPiece>,
    @InjectRepository(WeeklyAssignment) private assignmentRepo: Repository<WeeklyAssignment>,
  ) {}

  async exportToBuffer(month: string): Promise<Buffer> {
    const agents = await this.agentsService.findAll();
    const contentPieces = await this.contentService.findAll(month);
    const assignments = await this.scheduleService.findAll(month);
    const usageCounts = await this.scheduleService.getContentUsageCounts(month);

    // Group assignments by weekNumber → agentId
    const grid: Record<number, Record<string, WeeklyAssignment>> = {};
    const weekMeta: Record<number, { label: string; dateRange: string }> = {};
    for (const a of assignments) {
      if (!grid[a.weekNumber]) grid[a.weekNumber] = {};
      grid[a.weekNumber][a.agentId] = a;
      weekMeta[a.weekNumber] = { label: a.weekLabel, dateRange: a.weekDateRange || '' };
    }
    const weekNumbers = Object.keys(weekMeta).map(Number).sort();

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Schedule');

    // Build header row: MONTH | | CONTENT NAME | LOCATION | # TIMES USED | | AGENT NAME | LOCATION | | | [agent columns...]
    const agentColStart = 11; // column index (1-based) where agent columns start
    const headerValues: any[] = [
      'MONTH', '', 'CONTENT NAME', 'LOCATION', '# TIMES USED', '',
      'AGENT NAME', 'LOCATION', '', '',
      ...agents.map(a => a.name),
    ];
    sheet.addRow(headerValues);
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    // Collect content rows and week rows to interleave
    const maxRows = Math.max(contentPieces.length, weekNumbers.length * 2);
    let contentIdx = 0;

    for (let i = 0; i < maxRows || contentIdx < contentPieces.length; i++) {
      const cp = contentPieces[contentIdx];
      contentIdx++;

      const weekNum = weekNumbers[Math.floor(i / 2)];
      const isDateRow = i % 2 === 1;

      const row: any[] = [];

      // Content library columns (1-5)
      if (cp) {
        row[0] = contentIdx === 1 ? month : '';
        row[2] = cp.name;
        row[3] = cp.location || '';
        row[4] = usageCounts[cp.id] || 0;
      } else {
        row[0] = '';
        row[2] = '';
        row[3] = '';
        row[4] = '';
      }
      row[1] = '';
      row[5] = '';

      // Agent list columns (7-8) — first few rows
      const agent = agents[i];
      if (agent && i < agents.length) {
        row[6] = agent.name;
        row[7] = agent.location || '';
      } else {
        row[6] = '';
        row[7] = '';
      }
      row[8] = '';
      row[9] = '';

      // Week label or date range
      if (weekNum !== undefined) {
        if (!isDateRow) {
          row[9] = weekMeta[weekNum]?.label || `Week ${weekNum}`;
        } else {
          row[9] = weekMeta[weekNum]?.dateRange || '';
        }

        // Agent assignment cells
        for (let ai = 0; ai < agents.length; ai++) {
          const ag = agents[ai];
          const assignment = grid[weekNum]?.[ag.id];
          if (!isDateRow) {
            row[agentColStart - 1 + ai] = assignment?.contentPiece?.name || 'Not Assigned';
          } else {
            row[agentColStart - 1 + ai] = '';
          }
        }
      }

      const excelRow = sheet.addRow(row);

      // Color the agent cells based on assignment status
      if (weekNum !== undefined && !isDateRow) {
        for (let ai = 0; ai < agents.length; ai++) {
          const ag = agents[ai];
          const assignment = grid[weekNum]?.[ag.id];
          const colIdx = agentColStart + ai;
          const cell = excelRow.getCell(colIdx);
          const status = assignment?.status || 'not_assigned';
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: STATUS_BG[status] || STATUS_BG.not_assigned } };
          cell.font = { color: { argb: STATUS_FONT[status] || STATUS_FONT.not_assigned } };
        }
      }
    }

    // Add color legend
    sheet.addRow([]);
    const legendRow = sheet.addRow(['', '', '', '', '', '', '', '', '', '', 'BG COLOR GUIDE', '', 'TEXT COLOR GUIDE']);
    legendRow.font = { bold: true };

    const bgLabels = ['Week is past', 'Current Week', 'Future Week', 'Unplanned Content'];
    const bgColors = [PAST_BG, CURRENT_BG, FUTURE_BG, STATUS_BG.unplanned];
    const textLabels = ['Posted Content', 'Downloaded Content', 'Planned Content', 'Unplanned Content'];
    const textColors = [STATUS_FONT.posted, STATUS_FONT.downloaded, STATUS_FONT.planned, STATUS_FONT.unplanned];

    for (let i = 0; i < 4; i++) {
      const r = sheet.addRow(['', '', '', '', '', '', '', '', '', '', bgLabels[i], '', textLabels[i]]);
      r.getCell(11).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColors[i] } };
      r.getCell(13).font = { color: { argb: textColors[i] }, bold: true };
    }

    // Set column widths
    sheet.getColumn(1).width = 10;
    sheet.getColumn(3).width = 22;
    sheet.getColumn(4).width = 16;
    sheet.getColumn(5).width = 14;
    sheet.getColumn(7).width = 20;
    sheet.getColumn(8).width = 16;
    sheet.getColumn(10).width = 14;
    for (let ai = 0; ai < agents.length; ai++) {
      sheet.getColumn(agentColStart + ai).width = 22;
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async importFromBuffer(buffer: Buffer): Promise<{ agents: number; content: number; assignments: number; errors: string[] }> {
    const workbook = new ExcelJS.Workbook();
    // ExcelJS accepts Node.js Buffer at runtime; the type mismatch is due to Node 22+
    // changing Buffer to Buffer<ArrayBufferLike> while ExcelJS types expect Buffer<ArrayBuffer>.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(buffer as any);
    const sheet = workbook.worksheets[0];
    if (!sheet) throw new BadRequestException('No worksheet found');

    const errors: string[] = [];
    let agentsCreated = 0;
    let contentCreated = 0;
    let assignmentsCreated = 0;

    // Read header row to find agent column positions
    const headerRow = sheet.getRow(1);
    const headerValues = headerRow.values as any[];

    // Find month from first data row
    let month = 'Unknown';
    const agentNames: string[] = [];
    let agentColStart = -1;

    // Detect agent columns: columns after col 10 in header that are agent names
    for (let c = 1; c <= headerValues.length; c++) {
      const val = String(headerValues[c] || '').trim();
      if (val === 'MONTH') continue;
      if (c === 3 || c === 4 || c === 5 || c === 7 || c === 8) continue;
      if (c > 10 && val && val !== 'BG COLOR GUIDE' && val !== 'TEXT COLOR GUIDE' && val !== '') {
        if (agentColStart === -1) agentColStart = c;
        agentNames.push(val);
      }
    }

    if (agentColStart === -1) {
      agentColStart = 11;
    }

    // Pass 1: collect content pieces and agents from left columns
    const contentMap: Map<string, string> = new Map(); // name → id
    const agentMap: Map<string, string> = new Map(); // name → location

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const vals = row.values as any[];
      const monthVal = vals[1] ? String(vals[1]).trim() : '';
      if (monthVal) month = monthVal;

      const contentName = vals[3] ? String(vals[3]).trim() : '';

      if (contentName && contentName !== 'CONTENT NAME') {
        contentMap.set(contentName, '');
      }

      const agentName = vals[7] ? String(vals[7]).trim() : '';
      const agentLoc = vals[8] ? String(vals[8]).trim() : '';
      if (agentName && agentName !== 'AGENT NAME') {
        agentMap.set(agentName, agentLoc);
      }
    });

    // Create agents from left-side agent list
    for (const [name, location] of agentMap) {
      let agent = await this.agentRepo.findOne({ where: { name } });
      if (!agent) {
        await this.agentRepo.save(this.agentRepo.create({ name, location }));
        agentsCreated++;
      }
    }

    // Create agents from header columns if not already present
    for (const aName of agentNames) {
      let agent = await this.agentRepo.findOne({ where: { name: aName } });
      if (!agent) {
        await this.agentRepo.save(this.agentRepo.create({ name: aName }));
        agentsCreated++;
      }
    }

    // Create content pieces
    for (const [name] of contentMap) {
      let cp = await this.contentRepo.findOne({ where: { name, month } });
      if (!cp) {
        await this.contentRepo.save(this.contentRepo.create({ name, month }));
        contentCreated++;
      }
    }

    // Pass 2: parse week rows and assignments
    let currentWeekNumber = 0;
    let currentWeekLabel = '';
    let currentWeekDateRange = '';

    // Fetch all agents once to avoid N+1 queries inside the loop
    const allAgents = await this.agentRepo.find({ order: { name: 'ASC' } });

    const rows: any[][] = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      rows.push(row.values as any[]);
    });

    for (const vals of rows) {
      const col10 = vals[10] ? String(vals[10]).trim() : '';
      if (col10.toLowerCase().startsWith('week')) {
        currentWeekLabel = col10;
        currentWeekNumber = parseInt(col10.replace(/\D/g, '')) || currentWeekNumber + 1;
        currentWeekDateRange = '';
      } else if (col10.match(/\d+\/\d+/)) {
        currentWeekDateRange = col10;
        continue; // date range row, skip assignment parsing
      }

      if (!col10.toLowerCase().startsWith('week')) continue;

      // Parse agent assignments for this week row
      for (let ai = 0; ai < agentNames.length; ai++) {
        const agentName = agentNames[ai];
        const agent = allAgents.find(a => a.name === agentName);
        if (!agent) continue;

        const colIdx = agentColStart + ai;
        const cellVal = vals[colIdx] ? String(vals[colIdx]).trim() : '';

        let contentPieceId: string | undefined;
        if (cellVal && cellVal !== 'Not Assigned' && cellVal !== '') {
          let cp = await this.contentRepo.findOne({ where: { name: cellVal } });
          if (!cp) {
            cp = await this.contentRepo.save(this.contentRepo.create({ name: cellVal, month }));
          }
          contentPieceId = cp.id;
        }

        const existing = await this.assignmentRepo.findOne({
          where: { month, weekNumber: currentWeekNumber, agentId: agent.id },
        });
        if (!existing) {
          await this.assignmentRepo.save(this.assignmentRepo.create({
            month,
            weekNumber: currentWeekNumber,
            weekLabel: currentWeekLabel,
            weekDateRange: currentWeekDateRange,
            agentId: agent.id,
            contentPieceId: contentPieceId || undefined,
            status: contentPieceId ? AssignmentStatus.PLANNED : AssignmentStatus.NOT_ASSIGNED,
          }));
          assignmentsCreated++;
        }
      }
    }

    return { agents: agentsCreated, content: contentCreated, assignments: assignmentsCreated, errors };
  }
}
