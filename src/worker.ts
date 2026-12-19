import { NativeConnection, Worker } from '@temporalio/worker';
import { createClient } from 'redis';
import { taskQueue } from './config';
import { activities } from './activities';
import { supplierClient } from './suppliers';
import { offerStore } from './store';

async function main() {
  const redis = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true });
  redis.on('error', error => console.error('Redis error', error));
  await redis.connect();
  const connection = await NativeConnection.connect({ address: process.env.TEMPORAL_ADDRESS });
  try {
    const worker = await Worker.create({
      connection, taskQueue,
      workflowsPath: require.resolve('./workflows'),
      activities: activities(
        supplierClient(process.env.SUPPLIER_URL ?? 'http://localhost:3000'),
        offerStore(redis)
      )
    });
    await worker.run();
  } finally {
    redis.destroy();
    await connection.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
