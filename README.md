# Hotel Offer Orchestrator

An Express API compares two mock hotel suppliers through Temporal and filters the winning offers in Redis. The API and worker run as separate Node.js processes built from the same TypeScript project.

## Deploy locally

Install Docker with Compose v2 or newer. From the repository root, run

```sh
docker compose up -d --build --wait
docker compose ps
curl 'http://127.0.0.1:3000/health'
curl 'http://127.0.0.1:3000/api/hotels?city=delhi'
curl 'http://127.0.0.1:3000/api/hotels?city=delhi&minPrice=5340&maxPrice=5900'
```

The last request returns

```json
[
  { "name": "Holtin", "price": 5340, "supplier": "Supplier B", "commissionPct": 20 },
  { "name": "Radison", "price": 5900, "supplier": "Supplier A", "commissionPct": 13 }
]
```

Open [Temporal UI](http://127.0.0.1:8233) to inspect the workflow history and activity retries. Use `docker compose logs -f api worker` to follow logs. Run `docker compose down` to stop and remove the stack.

Compose binds the API and UI to localhost. Redis and Temporal gRPC stay on the Compose network. This deployment uses Temporal's in-memory development server. Restarting it clears workflow history. For production, configure a persistent Temporal cluster, authenticated connections, and durable infrastructure before exposing the API.

## HTTP contract

| GET route | Behavior |
| --- | --- |
| `/api/hotels?city=delhi` | All winners in ascending price order. Delhi includes Garden Suites and Lotus Inn from individual suppliers as well as the two shared hotels. |
| `/api/hotels?city=mumbai&maxPrice=5000` | Returns Sea View from Supplier A. Either price bound can be omitted. |
| `/api/hotels?city=unknown` | Returns HTTP 200 and `[]`. |
| `/supplierA/hotels`, `/supplierB/hotels` | Raw fixtures with hotel IDs and cities. Optional `city` selects one city. |
| `/health` | Probes both supplier endpoints concurrently. Returns 200 when both are up or 503 with individual statuses when degraded. This checks suppliers only. |

Search requires a single nonblank city of up to 100 characters after trimming and lowercasing. Both price bounds are inclusive. Use nonnegative decimal numbers without currency symbols. Invalid parameters such as repeated bounds or a minimum above the maximum return 400.

## Request flow and design

1. Express validates the query and starts a unique `searchHotels` workflow on the `hotel-offers` task queue.
2. The workflow schedules both supplier HTTP activities in parallel. The worker injects the HTTP client and Redis store into activities. The workflow contains no network I/O.
3. The pure `bestOffers` function groups by exact hotel name, keeping the cheapest complete offer. Supplier A wins equal prices because its results come first in the ordered input. Commission does not affect ranking.
4. A Redis activity atomically replaces a sorted set with the full list of winners, using price as score and serialized offer as member. Keys use `hotels:<city>:<workflowId>` and expire after five minutes. This isolates concurrent requests and lets activity retries overwrite the same snapshot. Empty results leave no key.
5. Redis runs `ZRANGEBYSCORE` on that set. For example, Delhi's 6000 to 6100 range returns an empty array because both offers in that range already lost to cheaper offers.

Each supplier HTTP call has a two-second timeout. Temporal allows three attempts per activity with exponential backoff and a four-second timeout per attempt. The workflow has a 30-second execution limit. A failed comparison returns 503 because the missing supplier could have the lowest price. Activity and workflow logs record failures.

To inspect the full stored list after a filtered request, copy a returned key from the first command into the second.

```sh
docker compose exec redis redis-cli --scan --pattern 'hotels:delhi:*'
docker compose exec redis redis-cli ZRANGE 'hotels:delhi:<workflowId>' 0 -1 WITHSCORES
```

## Tests

Use Node.js 22.22 or later in the 22.x series and npm. The unit suite builds the TypeScript source. The end-to-end suite requires the running Compose stack.

```sh
npm ci
npm test
npm run test:e2e
```

Import [the Postman collection](hotels.postman_collection.json) and run it with its default `baseUrl`, or use `npx --yes newman@6 run hotels.postman_collection.json`.

### Simulate a supplier outage

With the stack running, recreate the API with Supplier B disabled, test the degraded response, then restore normal operation.

```sh
SUPPLIER_B_DOWN=true docker compose up -d --wait api
curl -i http://127.0.0.1:3000/health
SUPPLIER_B_DOWN=true npm run test:e2e
docker compose up -d --wait api
npm run test:e2e
```
# hotel
