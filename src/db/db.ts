import Dexie, { type EntityTable } from 'dexie'

export interface FD {
  id: number
  bank: string
  principal: number
  rate: number
  startDate: string
  maturityDate: string
  maturityAmount?: number
}

export interface Fund {
  id: number
  name: string
  category: 'gold' | 'large' | 'flexi' | 'mid' | 'small' | 'liquid' | 'other'
  invested: number
  currentValue?: number
  sipAmount?: number
  sipDay?: number
}

export interface Category {
  id: number
  name: string
  budget: number
  sort: number
}

export interface Expense {
  id: number
  amount: number
  categoryId: number
  date: string
  note: string
}

export interface Income {
  id: number
  amount: number
  source: 'salary' | 'freelance' | 'interest' | 'other'
  date: string
  note: string
}

export interface Goal {
  id: number
  name: string
  target: number
  targetDate: string
  saved: number
}

export interface Setting {
  key: string
  value: unknown
}

const db = new Dexie('MoneyMatter') as Dexie & {
  fds: EntityTable<FD, 'id'>
  funds: EntityTable<Fund, 'id'>
  categories: EntityTable<Category, 'id'>
  expenses: EntityTable<Expense, 'id'>
  incomes: EntityTable<Income, 'id'>
  goals: EntityTable<Goal, 'id'>
  settings: EntityTable<Setting, 'key'>
}

db.version(1).stores({
  fds: '++id, maturityDate',
  funds: '++id, category',
  categories: '++id, sort',
  expenses: '++id, date, categoryId',
  incomes: '++id, date',
  goals: '++id',
  settings: 'key',
})

export { db }