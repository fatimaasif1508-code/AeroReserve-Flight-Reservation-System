import mongoose from 'mongoose';

export async function connectDB() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    // No external MongoDB configured -> spin up an embedded MongoDB instance.
    // The app still speaks pure MongoDB/Mongoose; point MONGODB_URI at any
    // real MongoDB server (Atlas, local mongod, Docker) for persistence.
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create({ instance: { dbName: 'aeroreserve' } });
    uri = mongod.getUri('aeroreserve');
    console.log('[db] MONGODB_URI not set — using embedded MongoDB instance');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[db] MongoDB connected');
}
