import Dexie, { type EntityTable } from 'dexie'

export interface FD {
  id: number
  bank: string
  principal: number
  rate: number
  startDate?: string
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

export interface Cash {
  id: number
  name: string
  balance: number
  updatedAt?: string
}

export interface Loan {
  id: number
  lender: string
  outstanding: number
  rate: number
  emi: number
  endDate?: string
}

export interface PF {
  id: number
  balance: number
  asOf: string
  employee?: number
  employer?: number
}

export interface HoldingType {
  id: number
  name: string
  nature: 'asset' | 'liability'
  sort: number
}

export interface CustomItem {
  id: number
  typeId: number
  name: string
  amount: number
  note?: string
}

const db = new Dexie('MoneyMatter') as Dexie & {
  fds: EntityTable<FD, 'id'>
  funds: EntityTable<Fund, 'id'>
  categories: EntityTable<Category, 'id'>
  expenses: EntityTable<Expense, 'id'>
  incomes: EntityTable<Income, 'id'>
  goals: EntityTable<Goal, 'id'>
  settings: EntityTable<Setting, 'key'>
  cash: EntityTable<Cash, 'id'>
  loans: EntityTable<Loan, 'id'>
  pf: EntityTable<PF, 'id'>
  holdingTypes: EntityTable<HoldingType, 'id'>
  items: EntityTable<CustomItem, 'id'>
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

db.version(2).stores({
  cash: '++id',
  loans: '++id',
})

db.version(3).stores({
  pf: '++id',
})

db.version(4).stores({
  cards: '++id',
  assets: '++id',
})

db.version(5).stores({
  cards: null,
  assets: null,
  holdingTypes: '++id, sort',
  items: '++id, typeId',
})

export { db }