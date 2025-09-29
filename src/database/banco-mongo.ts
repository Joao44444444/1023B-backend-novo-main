import { MongoClient } from 'mongodb'
const uri = process.env.MONGO_URI || 'mongodb://localhost:27017'
const dbName = process.env.MONGO_DB || 'bancoaula'
const client = new MongoClient(uri)
await client.connect()
const db = client.db(dbName)

export { db }