import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm'

/**
 * 产品实体
 * 存储店铺的产品信息
 */
@Entity('products')
export class Product {
  @PrimaryColumn({ comment: '产品编码' })
  code: string

  @Column({ comment: '产品名称' })
  name: string

  @Column({ comment: '产品分类', nullable: true })
  category: string

  @Column({ comment: '单价', type: 'decimal', precision: 10, scale: 2, default: 0 })
  price: number

  @Column({ comment: '单位', default: '杯' })
  unit: string

  @Column({ comment: '产品图片URL', nullable: true })
  imageUrl: string

  @Column({ comment: '产品描述', nullable: true })
  description: string

  @Column({ comment: '是否为重点产品', default: false })
  isKeyProduct: boolean

  @CreateDateColumn({ comment: '创建时间' })
  createdAt: Date

  @UpdateDateColumn({ comment: '更新时间' })
  updatedAt: Date
}
