/**
 * reset.ts - wipe all EasyLearn databases so you can start clean.
 *
 *   npm run reset:data    (from the project root)
 *
 * It drops each service's database. Run it before re-seeding if you want a
 * pristine dataset. (Dev only - obviously you would never point this at prod.)
 */
import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017';
const DATABASES = [
  'easylearn_auth',
  'easylearn_courses',
  'easylearn_enroll',
  'easylearn_notify',
];

async function main() {
  for (const db of DATABASES) {
    await mongoose.connect(`${MONGO_URI}/${db}`);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    console.log(`Dropped database: ${db}`);
  }
  console.log('\nAll EasyLearn databases reset. Run `npm run seed` to repopulate.');
}

main().catch((err) => {
  console.error('Reset failed:', err.message);
  process.exit(1);
});
