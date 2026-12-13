# Fetch client

The implementation is in `client.ts`.

Requirements:
- R1. Fetch JSON from a base URL by path.
- R2. Identical concurrent requests for a path share one network call.
- R3. Responses are cached for a TTL (default 30 seconds).
- R4. A request that fails with a network error or a 5xx status is retried
  up to 3 times with exponential backoff.
- R5. A caller can cancel its request.
- R6. A caller can tell whether a path is currently loading.
