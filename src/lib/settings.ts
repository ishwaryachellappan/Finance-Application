import { db } from '../db/db'

export const setSetting = (key: string, value: unknown) => db.settings.put({ key, value })