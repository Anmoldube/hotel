import { randomUUID } from 'node:crypto';
import { Client, Connection } from '@temporalio/client';
import type { searchHotels } from './workflows';
import { supplierClient } from './suppliers';
import { createApp } from './http';
import { taskQueue } from './config';

async function main() {
  const connection = await Connection.connect({ address: process.env.TEMPORAL_ADDRESS });
  const client = new Client({ connection });
  const port = Number(process.env.PORT ?? 3000);
  const app = createApp(
    input => connection.withDeadline(Date.now() + 35000, () =>
      client.workflow.execute<typeof searchHotels>('searchHotels', {
        taskQueue, workflowId: randomUUID(), args: [input], workflowExecutionTimeout: '30 seconds'
      })),
    supplierClient(`http://127.0.0.1:${port}`),
    process.env.SUPPLIER_B_DOWN === 'true'
  );
  const server = app.listen(port, () => console.log('Listening on port', port));
  const close = () => server.close(() => void connection.close());
  process.once('SIGTERM', close);
  process.once('SIGINT', close);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
