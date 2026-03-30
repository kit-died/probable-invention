import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Agent } from '../agents/agent.entity';
import { ContentPiece } from '../content/content-piece.entity';

export enum AssignmentStatus {
  POSTED = 'posted',
  DOWNLOADED = 'downloaded',
  PLANNED = 'planned',
  UNPLANNED = 'unplanned',
  NOT_ASSIGNED = 'not_assigned',
}

@Entity()
export class WeeklyAssignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  month: string;

  @Column()
  weekNumber: number;

  @Column()
  weekLabel: string;

  @Column({ nullable: true })
  weekDateRange: string;

  @Column()
  agentId: string;

  @ManyToOne(() => Agent, (a) => a.assignments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agentId' })
  agent: Agent;

  @Column({ nullable: true })
  contentPieceId: string;

  @ManyToOne(() => ContentPiece, (c) => c.assignments, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'contentPieceId' })
  contentPiece: ContentPiece;

  @Column({ type: 'simple-enum', enum: AssignmentStatus, default: AssignmentStatus.NOT_ASSIGNED })
  status: AssignmentStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
