import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { WeeklyAssignment } from '../schedule/weekly-assignment.entity';

@Entity()
export class ContentPiece {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @Column({ nullable: true })
  month: string;

  @OneToMany(() => WeeklyAssignment, (a) => a.contentPiece)
  assignments: WeeklyAssignment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
