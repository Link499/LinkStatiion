import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm'

/**
 * 操作日志实体
 * 记录所有库存操作日志
 */
@Entity('operation_logs')
export class OperationLog {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ comment: '操作类型: CHECK_INVENTORY, SET_INVENTORY, BATCH_SET_INVENTORY' })
  action: string

  @Column({ comment: '产品编码', nullable: true })
  productId: string

  @Column({ comment: '设置的数量', nullable: true })
  quantity: number

  @Column({ comment: '操作的平台（逗号分隔）', nullable: true })
  platforms: string

  @Column({ comment: '操作结果', type: 'text', nullable: true })
  result: string

  @Column({ 
    comment: '状态: success, failed, partial', 
    default: 'success' 
  })
  status: string

  @Column({ comment: '错误信息', type: 'text', nullable: true })
  errorMsg: string

  @CreateDateColumn({ comment: '操作时间' })
  createdAt: Date
}
