import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm'

/**
 * 平台账号实体
 * 存储各平台商家后台的登录账号信息
 */
@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ comment: '平台代码: jd, meituan, douyin, ele' })
  platform: string

  @Column({ comment: '登录用户名/手机号' })
  username: string

  @Column({ comment: '登录密码（加密存储）', select: false })
  password: string

  @Column({ comment: '备注信息', nullable: true })
  remark: string

  @Column({ comment: '是否启用', default: true })
  isActive: boolean

  @CreateDateColumn({ comment: '创建时间' })
  createdAt: Date

  @UpdateDateColumn({ comment: '更新时间' })
  updatedAt: Date
}
