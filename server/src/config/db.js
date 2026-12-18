import dns from 'node:dns';
import mongoose from 'mongoose';

/**
 * Connects Mongoose to MongoDB using the provided URI or MONGODB_URI env variable.
 * On Windows/ISP networks where local DNS refuses SRV lookups (`querySrv ECONNREFUSED`),
 * retries once using public DNS resolvers (8.8.8.8, 1.1.1.1).
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  const mongoUri = uri || 'mongodb://127.0.0.1:27017/lamb_career_hub';

  mongoose.set('strictQuery', true);

  try {
    return await mongoose.connect(mongoUri);
  } catch (err) {
    if (
      err?.code === 'ECONNREFUSED' &&
      err?.syscall === 'querySrv' &&
      mongoUri.startsWith('mongodb+srv://')
    ) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return await mongoose.connect(mongoUri);
    }
    throw err;
  }
}
