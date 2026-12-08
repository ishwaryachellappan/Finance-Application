import { db } from '../db/db'

const defaults = ['Rent', 'Food', 'Travel', 'Shopping', 'Bills', 'Other']

export async function ensureCategories() {
  await db.transaction('rw', db.categories, async () => {
    if ((await db.categories.count()) > 0) return
    await db.categories.bulkAdd(defaults.map((name, i) => ({ name, budget: 0, sort: i })))
  })
}