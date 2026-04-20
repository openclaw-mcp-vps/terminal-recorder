import AWS from "aws-sdk";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { retentionDaysForPlan, type AccessPlan } from "@/lib/auth";

export interface StoredAsset {
  filename: string;
  key: string;
  contentType: string;
  size: number;
}

export interface Recording {
  id: string;
  title: string;
  ownerEmail: string;
  plan: AccessPlan;
  createdAt: string;
  retentionDays: number | null;
  expiresAt: string | null;
  command?: string;
  durationSeconds?: number;
  cols?: number;
  rows?: number;
  assets: {
    cast?: StoredAsset;
    gif?: StoredAsset;
    mp4?: StoredAsset;
  };
}

export interface OrderRecord {
  orderId: string;
  email: string;
  status: "active" | "inactive";
  plan: "pro";
  updatedAt: string;
  eventName: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORAGE_DIR = path.join(DATA_DIR, "storage");
const RECORDINGS_PATH = path.join(DATA_DIR, "recordings.json");
const ORDERS_PATH = path.join(DATA_DIR, "orders.json");

const s3Enabled =
  Boolean(process.env.AWS_ACCESS_KEY_ID) && Boolean(process.env.AWS_SECRET_ACCESS_KEY) && Boolean(process.env.AWS_S3_BUCKET);

const s3 = s3Enabled
  ? new AWS.S3({
      region: process.env.AWS_REGION ?? "us-east-1"
    })
  : null;

async function ensureStore() {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(STORAGE_DIR, { recursive: true });

  for (const filePath of [RECORDINGS_PATH, ORDERS_PATH]) {
    try {
      await readFile(filePath, "utf8");
    } catch {
      await writeFile(filePath, "[]", "utf8");
    }
  }
}

async function readJsonFile<T>(filePath: string): Promise<T> {
  await ensureStore();
  const content = await readFile(filePath, "utf8");
  return JSON.parse(content) as T;
}

async function writeJsonFile<T>(filePath: string, value: T) {
  await ensureStore();
  await writeFile(filePath, JSON.stringify(value, null, 2), "utf8");
}

export async function saveAsset(params: {
  recordingId: string;
  filename: string;
  contentType: string;
  bytes: Buffer;
}): Promise<StoredAsset> {
  const cleanName = path.basename(params.filename).replace(/\s+/g, "-");
  const storageKey = `recordings/${params.recordingId}/${cleanName}`;

  if (s3 && process.env.AWS_S3_BUCKET) {
    await s3
      .putObject({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: storageKey,
        Body: params.bytes,
        ContentType: params.contentType
      })
      .promise();

    return {
      filename: cleanName,
      key: `s3:${storageKey}`,
      contentType: params.contentType,
      size: params.bytes.byteLength
    };
  }

  const fullPath = path.join(STORAGE_DIR, storageKey);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, params.bytes);

  return {
    filename: cleanName,
    key: `local:${storageKey}`,
    contentType: params.contentType,
    size: params.bytes.byteLength
  };
}

export async function readAsset(asset: StoredAsset): Promise<Buffer | null> {
  if (asset.key.startsWith("s3:")) {
    if (!s3 || !process.env.AWS_S3_BUCKET) {
      return null;
    }

    const s3Key = asset.key.slice(3);
    const object = await s3
      .getObject({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: s3Key
      })
      .promise();

    if (!object.Body) {
      return null;
    }

    return Buffer.isBuffer(object.Body) ? object.Body : Buffer.from(object.Body as Uint8Array);
  }

  const localKey = asset.key.slice("local:".length);
  const fullPath = path.join(STORAGE_DIR, localKey);

  try {
    return await readFile(fullPath);
  } catch {
    return null;
  }
}

function isExpired(recording: Recording) {
  return Boolean(recording.expiresAt && new Date(recording.expiresAt).getTime() <= Date.now());
}

export async function createRecording(params: {
  id?: string;
  title: string;
  ownerEmail: string;
  plan: AccessPlan;
  assets: Recording["assets"];
  command?: string;
  cols?: number;
  rows?: number;
  durationSeconds?: number;
}) {
  const recordings = await readJsonFile<Recording[]>(RECORDINGS_PATH);
  const retentionDays = retentionDaysForPlan(params.plan);
  const createdAt = new Date().toISOString();
  const expiresAt = retentionDays ? new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000).toISOString() : null;
  const id = params.id ?? randomUUID();

  const record: Recording = {
    id,
    title: params.title,
    ownerEmail: params.ownerEmail,
    plan: params.plan,
    createdAt,
    retentionDays,
    expiresAt,
    command: params.command,
    cols: params.cols,
    rows: params.rows,
    durationSeconds: params.durationSeconds,
    assets: params.assets
  };

  recordings.unshift(record);
  await writeJsonFile(RECORDINGS_PATH, recordings);
  return record;
}

export async function getRecordingById(id: string, options?: { includeExpired?: boolean }) {
  const recordings = await readJsonFile<Recording[]>(RECORDINGS_PATH);
  const record = recordings.find((item) => item.id === id);
  if (!record) {
    return null;
  }

  if (!options?.includeExpired && isExpired(record)) {
    return null;
  }

  return record;
}

export async function listRecordingsByOwner(ownerEmail: string) {
  const recordings = await readJsonFile<Recording[]>(RECORDINGS_PATH);
  return recordings.filter((record) => record.ownerEmail === ownerEmail && !isExpired(record));
}

export async function upsertOrder(input: Omit<OrderRecord, "updatedAt">) {
  const orders = await readJsonFile<OrderRecord[]>(ORDERS_PATH);
  const updatedAt = new Date().toISOString();
  const existingIndex = orders.findIndex((order) => order.orderId === input.orderId);

  if (existingIndex >= 0) {
    orders[existingIndex] = { ...orders[existingIndex], ...input, updatedAt };
  } else {
    orders.unshift({ ...input, updatedAt });
  }

  await writeJsonFile(ORDERS_PATH, orders);
}

export async function findOrder(orderId: string, email: string) {
  const orders = await readJsonFile<OrderRecord[]>(ORDERS_PATH);
  return orders.find(
    (order) => order.orderId === orderId && order.email.toLowerCase() === email.trim().toLowerCase() && order.status === "active"
  );
}

export function toPublicRecording(recording: Recording, origin: string) {
  const assetUrl = (asset?: StoredAsset) =>
    asset ? `${origin}/api/files/${recording.id}/${encodeURIComponent(asset.filename)}` : null;

  return {
    id: recording.id,
    title: recording.title,
    ownerEmail: recording.ownerEmail,
    plan: recording.plan,
    createdAt: recording.createdAt,
    expiresAt: recording.expiresAt,
    command: recording.command,
    durationSeconds: recording.durationSeconds,
    cols: recording.cols,
    rows: recording.rows,
    castUrl: assetUrl(recording.assets.cast),
    gifUrl: assetUrl(recording.assets.gif),
    mp4Url: assetUrl(recording.assets.mp4),
    shareUrl: `${origin}/recordings/${recording.id}`
  };
}

export function resolveAssetFromFilename(recording: Recording, filename: string) {
  const byName = [recording.assets.cast, recording.assets.gif, recording.assets.mp4].find((asset) => asset?.filename === filename);
  return byName ?? null;
}
