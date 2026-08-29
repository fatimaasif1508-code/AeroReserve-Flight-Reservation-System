// Pre-downloads and verifies the embedded MongoDB binary during image build,
// so the first container boot starts quickly and works offline afterwards.
import { MongoMemoryServer } from 'mongodb-memory-server';

console.log('[warmup] preparing embedded MongoDB binary…');
const mongod = await MongoMemoryServer.create({ instance: { dbName: 'aeroreserve' } });
await mongod.stop();
console.log('[warmup] embedded MongoDB ready');
