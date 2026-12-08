import { db } from '../db/db'

export async function seedMyData() {
  await db.transaction('rw', db.fds, db.funds, db.cash, async () => {
    if ((await db.fds.count()) + (await db.funds.count()) + (await db.cash.count()) > 0) return

    const maturityDate = '2027-10-16'
    await db.fds.bulkAdd([
      { bank: 'FD 1', principal: 100000, rate: 6.45, maturityDate },
      { bank: 'FD 2', principal: 50000, rate: 6.45, maturityDate },
      { bank: 'FD 3', principal: 50000, rate: 6.45, maturityDate },
    ])

    await db.funds.bulkAdd([
      { name: 'HDFC Gold ETF', category: 'gold', invested: 51450 },
      { name: 'DSP Large Cap', category: 'large', invested: 28620 },
      { name: 'UTI Nifty 50', category: 'large', invested: 15990 },
      { name: 'HDFC Focused', category: 'flexi', invested: 4000 },
      { name: 'HDFC Liquid Fund', category: 'liquid', invested: 1530 },
      { name: 'Bandhan Small Cap', category: 'small', invested: 5000 },
      { name: 'Nippon Large Cap', category: 'large', invested: 3600 },
      { name: 'Parag Parikh Flexi Cap', category: 'flexi', invested: 14900 },
      { name: 'White Oak Flexi Cap', category: 'flexi', invested: 3000 },
    ])

    await db.cash.add({ name: 'Cash in hand', balance: 50000 })
  })
}