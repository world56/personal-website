import {
  unlink,
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  createWriteStream,
} from "fs";
import { join } from "path";
import { env } from "@/lib/env";
import { Cacheable } from "cacheable";
import { PrismaPg } from "@prisma/adapter-pg";
import { checkLanguage } from "@/lib/language";
import { databaseProvider } from "@/lib/database";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../generated/prisma/client";
import { PrismaClient as PrismaClientPg } from "../../generated/prisma-pg/client";

import { ENUM_COMMON } from "@/enum/common";

import type { CacheableOptions } from "cacheable";

/**
 * @name LocalStorage 本地存储
 */
class LocalStorage {
  readonly FOLDER_PATH = join(process.cwd(), "./resource");
  readonly FILE_PATH = join(process.cwd(), "./resource/config.json");

  /**
   * @name set 新增、设置值
   * @description merge操作，不会影响其他已经存在的值
   */
  set(obj: object) {
    try {
      const data = { ...this.get(), ...obj };
      const writer = createWriteStream(this.FILE_PATH, { autoClose: true });
      writer.write(JSON.stringify(data));
      writer.end();
      return data;
    } catch (error) {
      console.log("ERROR-LocalStorage-SET", error);
      return {};
    }
  }

  /**
   * @name get 获取配置
   */
  get(): Record<string, string> {
    try {
      !existsSync(this.FOLDER_PATH) && mkdirSync(this.FOLDER_PATH);
      !existsSync(this.FILE_PATH) && writeFileSync(this.FILE_PATH, "{}");
      const json = readFileSync(this.FILE_PATH, "utf-8");
      return JSON.parse(json);
    } catch (error) {
      console.log("ERROR-LocalStorage-GET", error);
      return {};
    }
  }

  /**
   * @name remove 删除文件
   */
  remove(name: string) {
    const path = `${this.FOLDER_PATH}/${name}`;
    if (existsSync(path)) {
      return unlink(path, (err) => (err ? false : true));
    }
    return false;
  }

  /**
   * @name language 获取系统语言
   */
  language() {
    const language = this.get().language || env("LANG");
    return checkLanguage(language as ENUM_COMMON.LANG) ? language : "zh-Hans";
  }
}

class MemoryStorage extends Cacheable {
  constructor(props?: CacheableOptions) {
    super(props);
  }

  async incr(params: {
    ttl: string;
    maximum: number;
    key: string | null | undefined;
  }) {
    const { key, maximum, ttl } = params;
    const KEY = key ?? "unknown";
    let int = (await this.get<number>(KEY)) ?? 0;
    if (maximum && maximum === int) return false;
    await this.set(KEY, ++int, ttl);
    return await this.get(KEY);
  }

  async decr(key: string) {
    let int = await this.get<number>(key);
    if (typeof int === "number" && int) {
      await this.set(key, --int);
    }
  }
}

function prismaClient() {
  if (!global.prisma) {
    global.prisma = createPrisma();
  }
  return global.prisma;
}

const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = prismaClient();
    const value = client[property as keyof PrismaClient];
    return typeof value === "function" ? value.bind(client) : value;
  },
});

function createPrisma(): PrismaClient {
  const url = env("DATABASE_URL");
  if (!url) throw new Error("DATABASE_URL is not set");
  if (databaseProvider() === "postgresql") {
    return new PrismaClientPg({
      adapter: new PrismaPg(url),
    }) as unknown as PrismaClient;
  }
  return new PrismaClient({ adapter: new PrismaMariaDb(url) });
}

const DBlocal = global.DBlocal || new LocalStorage();
global.DBlocal = DBlocal;

const cacheable = global.cacheable || new MemoryStorage();
global.cacheable = cacheable;

export { DBlocal, cacheable, prisma };
