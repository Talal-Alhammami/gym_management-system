// ioredis-mock ships without types; it implements the ioredis Redis API in memory.
declare module "ioredis-mock" {
  import type { Redis, RedisOptions } from "ioredis";

  const RedisMock: new (options?: RedisOptions) => Redis;
  export default RedisMock;
}
