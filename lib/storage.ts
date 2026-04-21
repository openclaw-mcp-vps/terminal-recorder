import { randomBytes, randomUUID } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type PlanTier = "free" | "pro";

export type CustomerRecord = {
  email: string;
  plan: PlanTier;
  purchasedAt: string;
  source: "stripe" | "manual";
  lastEventId: string | null;
};

export type AccessTokenRecord = {
  token: string;
  email: string;
  plan: PlanTier;
  createdAt: string;
};

export type RecordingRecord = {
  id: string;
  ownerEmail: string;
  title: string;
  createdAt: string;
  expiresAt: string | null;
  castPath: string;
  gifPath: string | null;
  mp4Path: string | null;
};

type CustomersFile = {
  customers: CustomerRecord[];
};

type TokensFile = {
  tokens: AccessTokenRecord[];
};

type RecordingsFile = {
  recordings: RecordingRecord[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const CUSTOMERS_FILE = path.join(DATA_DIR, "customers.json");
const TOKENS_FILE = path.join(DATA_DIR, "tokens.json");
const RECORDINGS_FILE = path.join(DATA_DIR, "recordings.json");

const FREE_RETENTION_DAYS = 30;

let writeChain: Promise<void> = Promise.resolve();

async function fileExists(filePath: string) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function ensureInitialized() {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(UPLOADS_DIR, { recursive: true });

  if (!(await fileExists(CUSTOMERS_FILE))) {
    await writeFile(CUSTOMERS_FILE, JSON.stringify({ customers: [] }, null, 2), "utf8");
  }

  if (!(await fileExists(TOKENS_FILE))) {
    await writeFile(TOKENS_FILE, JSON.stringify({ tokens: [] }, null, 2), "utf8");
  }

  if (!(await fileExists(RECORDINGS_FILE))) {
    await writeFile(RECORDINGS_FILE, JSON.stringify({ recordings: [] }, null, 2), "utf8");
  }
}

async function readJson<T>(filePath: string): Promise<T> {
  await ensureInitialized();
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

async function withWriteLock<T>(task: () => Promise<T>): Promise<T> {
  const run = writeChain.then(task, task);
  writeChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function writeJson(filePath: string, content: unknown) {
  await writeFile(filePath, JSON.stringify(content, null, 2), "utf8");
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isExpired(recording: RecordingRecord) {
  if (!recording.expiresAt) {
    return false;
  }

  return Date.now() > Date.parse(recording.expiresAt);
}

async function pruneExpiredRecordings() {
  const db = await readJson<RecordingsFile>(RECORDINGS_FILE);
  const next = db.recordings.filter((recording) => !isExpired(recording));

  if (next.length !== db.recordings.length) {
    await writeJson(RECORDINGS_FILE, { recordings: next } satisfies RecordingsFile);
  }
}

export async function upsertPaidCustomer({
  email,
  source,
  eventId
}: {
  email: string;
  source: CustomerRecord["source"];
  eventId: string | null;
}) {
  const normalized = normalizeEmail(email);

  return withWriteLock(async () => {
    const db = await readJson<CustomersFile>(CUSTOMERS_FILE);
    const now = new Date().toISOString();
    const existing = db.customers.find((customer) => customer.email === normalized);

    if (existing) {
      existing.plan = "pro";
      existing.purchasedAt = existing.purchasedAt || now;
      existing.source = source;
      existing.lastEventId = eventId;
    } else {
      db.customers.push({
        email: normalized,
        plan: "pro",
        purchasedAt: now,
        source,
        lastEventId: eventId
      });
    }

    await writeJson(CUSTOMERS_FILE, db);
    return db.customers.find((customer) => customer.email === normalized) ?? null;
  });
}

export async function getCustomerByEmail(email: string) {
  const db = await readJson<CustomersFile>(CUSTOMERS_FILE);
  const normalized = normalizeEmail(email);
  return db.customers.find((customer) => customer.email === normalized) ?? null;
}

export async function createAccessToken(email: string) {
  const customer = await getCustomerByEmail(email);
  if (!customer || customer.plan !== "pro") {
    return null;
  }

  const token = randomBytes(24).toString("hex");
  const record: AccessTokenRecord = {
    token,
    email: customer.email,
    plan: customer.plan,
    createdAt: new Date().toISOString()
  };

  await withWriteLock(async () => {
    const db = await readJson<TokensFile>(TOKENS_FILE);
    const next = db.tokens.filter((item) => item.email !== customer.email);
    next.push(record);
    await writeJson(TOKENS_FILE, { tokens: next } satisfies TokensFile);
  });

  return record;
}

export async function getAccessToken(token: string) {
  const db = await readJson<TokensFile>(TOKENS_FILE);
  return db.tokens.find((item) => item.token === token) ?? null;
}

export async function saveRecordingAsset({
  recordingId,
  fileName,
  bytes
}: {
  recordingId: string;
  fileName: string;
  bytes: Buffer;
}) {
  await ensureInitialized();
  const dir = path.join(UPLOADS_DIR, recordingId);
  await mkdir(dir, { recursive: true });

  const assetPath = path.join(dir, fileName);
  await writeFile(assetPath, bytes);

  return path.relative(DATA_DIR, assetPath);
}

export async function createRecording({
  recordingId,
  ownerEmail,
  title,
  castPath,
  gifPath,
  mp4Path,
  plan
}: {
  recordingId?: string;
  ownerEmail: string;
  title: string;
  castPath: string;
  gifPath: string | null;
  mp4Path: string | null;
  plan: PlanTier;
}) {
  const createdAt = new Date();
  const recording: RecordingRecord = {
    id: recordingId ?? randomUUID(),
    ownerEmail,
    title: title.trim() || "Terminal session",
    createdAt: createdAt.toISOString(),
    expiresAt:
      plan === "pro"
        ? null
        : new Date(createdAt.getTime() + FREE_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
    castPath,
    gifPath,
    mp4Path
  };

  await withWriteLock(async () => {
    await pruneExpiredRecordings();
    const db = await readJson<RecordingsFile>(RECORDINGS_FILE);
    db.recordings.unshift(recording);
    await writeJson(RECORDINGS_FILE, db);
  });

  return recording;
}

export async function listRecordingsByOwner(ownerEmail: string) {
  await withWriteLock(async () => {
    await pruneExpiredRecordings();
  });

  const db = await readJson<RecordingsFile>(RECORDINGS_FILE);
  return db.recordings
    .filter((recording) => recording.ownerEmail === normalizeEmail(ownerEmail))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function getRecordingById(id: string) {
  await withWriteLock(async () => {
    await pruneExpiredRecordings();
  });

  const db = await readJson<RecordingsFile>(RECORDINGS_FILE);
  return db.recordings.find((recording) => recording.id === id) ?? null;
}

export async function getRecordingAssetPath(
  recording: RecordingRecord,
  kind: "cast" | "gif" | "mp4"
) {
  const relativePath =
    kind === "cast"
      ? recording.castPath
      : kind === "gif"
        ? recording.gifPath
        : recording.mp4Path;

  if (!relativePath) {
    return null;
  }

  return path.join(DATA_DIR, relativePath);
}
