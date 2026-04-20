import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type PlanTier = "free" | "pro";

export type Recording = {
  id: string;
  title: string;
  castUrl: string;
  gifUrl: string | null;
  mp4Url: string | null;
  createdAt: string;
  ownerEmail: string;
};

export type SaveRecordingInput = {
  title: string;
  cast: Buffer;
  gif: Buffer | null;
  mp4: Buffer | null;
  ownerEmail: string;
};

export type Entitlement = {
  orderId: string;
  email: string;
  plan: PlanTier;
  purchasedAt: string;
  expiresAt: string | null;
};

const DATA_DIR = path.join(process.cwd(), ".data");
const PUBLIC_RECORDINGS_DIR = path.join(process.cwd(), "public", "recordings");
const RECORDINGS_INDEX_FILE = path.join(DATA_DIR, "recordings.json");
const ENTITLEMENTS_FILE = path.join(DATA_DIR, "entitlements.json");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseBucket = process.env.SUPABASE_BUCKET ?? "recordings";

let supabaseClient: SupabaseClient | null = null;
if (supabaseUrl && supabaseServiceRoleKey) {
  supabaseClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

async function ensureDirs() {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(PUBLIC_RECORDINGS_DIR, { recursive: true });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonFile<T>(filePath: string, data: T): Promise<void> {
  await ensureDirs();
  await writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 64);
}

async function persistAsset(
  id: string,
  fileName: string,
  contents: Buffer,
  contentType: string
): Promise<string> {
  if (supabaseClient) {
    const storagePath = `${id}/${fileName}`;
    const { error } = await supabaseClient.storage.from(supabaseBucket).upload(storagePath, contents, {
      contentType,
      upsert: true
    });

    if (error) {
      throw new Error(`Supabase upload failed for ${fileName}: ${error.message}`);
    }

    const { data } = supabaseClient.storage.from(supabaseBucket).getPublicUrl(storagePath);
    return data.publicUrl;
  }

  const recordingDir = path.join(PUBLIC_RECORDINGS_DIR, id);
  await mkdir(recordingDir, { recursive: true });
  await writeFile(path.join(recordingDir, fileName), contents);
  return `/recordings/${id}/${fileName}`;
}

export async function saveRecording(input: SaveRecordingInput): Promise<Recording> {
  await ensureDirs();

  const id = crypto.randomUUID();
  const titleSlug = slugify(input.title) || "terminal-session";
  const castFileName = `${titleSlug}.cast`;
  const gifFileName = `${titleSlug}.gif`;
  const mp4FileName = `${titleSlug}.mp4`;

  const castUrl = await persistAsset(id, castFileName, input.cast, "application/asciinema");
  const gifUrl = input.gif
    ? await persistAsset(id, gifFileName, input.gif, "image/gif")
    : null;
  const mp4Url = input.mp4
    ? await persistAsset(id, mp4FileName, input.mp4, "video/mp4")
    : null;

  const record: Recording = {
    id,
    title: input.title,
    castUrl,
    gifUrl,
    mp4Url,
    createdAt: new Date().toISOString(),
    ownerEmail: input.ownerEmail
  };

  const existing = await readJsonFile<Recording[]>(RECORDINGS_INDEX_FILE, []);
  existing.unshift(record);
  await writeJsonFile(RECORDINGS_INDEX_FILE, existing);

  return record;
}

export async function listRecordingsByOwner(email: string): Promise<Recording[]> {
  const all = await readJsonFile<Recording[]>(RECORDINGS_INDEX_FILE, []);
  return all.filter((item) => item.ownerEmail.toLowerCase() === email.toLowerCase());
}

export async function getRecordingById(id: string): Promise<Recording | null> {
  const all = await readJsonFile<Recording[]>(RECORDINGS_INDEX_FILE, []);
  return all.find((item) => item.id === id) ?? null;
}

export async function upsertEntitlement(entitlement: Entitlement): Promise<void> {
  await ensureDirs();
  const existing = await readJsonFile<Entitlement[]>(ENTITLEMENTS_FILE, []);
  const filtered = existing.filter(
    (item) => !(item.orderId === entitlement.orderId && item.email.toLowerCase() === entitlement.email.toLowerCase())
  );
  filtered.unshift(entitlement);
  await writeJsonFile(ENTITLEMENTS_FILE, filtered);
}

export async function findEntitlement(orderId: string, email: string): Promise<Entitlement | null> {
  const entitlements = await readJsonFile<Entitlement[]>(ENTITLEMENTS_FILE, []);
  return (
    entitlements.find(
      (item) =>
        item.orderId === orderId && item.email.toLowerCase() === email.toLowerCase()
    ) ?? null
  );
}

export function isEntitlementActive(entitlement: Entitlement): boolean {
  if (!entitlement.expiresAt) {
    return true;
  }

  return new Date(entitlement.expiresAt).getTime() > Date.now();
}
