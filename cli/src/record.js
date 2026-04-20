#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { Command } = require("commander");
const ffmpegPath = require("ffmpeg-static");
const { uploadArtifacts } = require("./upload");

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function commandExists(cmd) {
  const result = spawnSync("bash", ["-lc", `command -v ${cmd}`], { stdio: "ignore" });
  return result.status === 0;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    ...options
  });

  if (result.status !== 0) {
    throw new Error(`${command} exited with status ${result.status}`);
  }
}

function parseCastMetadata(castPath) {
  const raw = fs.readFileSync(castPath, "utf8");
  const lines = raw.split("\n").filter(Boolean);
  if (!lines.length) {
    return { cols: undefined, rows: undefined, durationSeconds: undefined };
  }

  let cols;
  let rows;
  let durationSeconds;

  try {
    const header = JSON.parse(lines[0]);
    cols = Number.isFinite(header.width) ? header.width : undefined;
    rows = Number.isFinite(header.height) ? header.height : undefined;
  } catch {
    return { cols: undefined, rows: undefined, durationSeconds: undefined };
  }

  if (lines.length > 1) {
    try {
      const event = JSON.parse(lines[lines.length - 1]);
      if (Array.isArray(event) && typeof event[0] === "number") {
        durationSeconds = event[0];
      }
    } catch {
      durationSeconds = undefined;
    }
  }

  return { cols, rows, durationSeconds };
}

function buildOutputPaths(outputDir) {
  const castPath = path.join(outputDir, "session.cast");
  const gifPath = path.join(outputDir, "session.gif");
  const mp4Path = path.join(outputDir, "session.mp4");
  return { castPath, gifPath, mp4Path };
}

function renderGif(castPath, gifPath) {
  if (commandExists("agg")) {
    run("agg", [castPath, gifPath]);
    return true;
  }

  if (commandExists("docker")) {
    const castDir = path.dirname(castPath);
    const castFile = path.basename(castPath);
    const gifFile = path.basename(gifPath);
    run("docker", [
      "run",
      "--rm",
      "-v",
      `${castDir}:/data`,
      "ghcr.io/asciinema/agg",
      castFile,
      gifFile
    ]);
    return true;
  }

  console.warn("[tr] Skipping GIF render: agg not found (or Docker unavailable).");
  return false;
}

function renderMp4(gifPath, mp4Path) {
  if (!ffmpegPath) {
    console.warn("[tr] Skipping MP4 render: ffmpeg-static binary unavailable.");
    return false;
  }

  run(ffmpegPath, [
    "-y",
    "-i",
    gifPath,
    "-vf",
    "scale=trunc(iw/2)*2:trunc(ih/2)*2",
    "-movflags",
    "+faststart",
    "-pix_fmt",
    "yuv420p",
    mp4Path
  ]);
  return true;
}

async function handleRecord(options) {
  if (!commandExists("asciinema")) {
    throw new Error("asciinema is required. Install it first: https://asciinema.org/docs/installation");
  }

  const outputDir = path.resolve(
    options.output || path.join(process.cwd(), "recordings", new Date().toISOString().replace(/[:.]/g, "-"))
  );

  ensureDir(outputDir);
  const { castPath, gifPath, mp4Path } = buildOutputPaths(outputDir);
  const shell = process.env.SHELL || "bash";

  const args = ["rec", "--overwrite", castPath];
  if (options.command) {
    args.push("-c", options.command);
  } else {
    args.push("-c", `${shell} -i`);
  }

  console.log(`[tr] Recording session to ${castPath}`);
  run("asciinema", args);

  let gifCreated = false;
  let mp4Created = false;

  if (!options.skipGif) {
    console.log("[tr] Rendering GIF...");
    gifCreated = renderGif(castPath, gifPath);
  }

  if (!options.skipMp4 && gifCreated) {
    console.log("[tr] Rendering MP4...");
    mp4Created = renderMp4(gifPath, mp4Path);
  }

  const metadata = parseCastMetadata(castPath);

  if (!options.noUpload) {
    const token = options.token || process.env.TR_ACCESS_TOKEN;
    const server = options.server || process.env.TR_SERVER_URL || "http://localhost:3000";

    console.log(`[tr] Uploading to ${server}...`);
    const result = await uploadArtifacts({
      server,
      token,
      title: options.title,
      castPath,
      gifPath: gifCreated ? gifPath : undefined,
      mp4Path: mp4Created ? mp4Path : undefined,
      command: options.command,
      cols: metadata.cols,
      rows: metadata.rows,
      durationSeconds: metadata.durationSeconds
    });

    console.log("[tr] Upload complete:");
    console.log(`  share: ${result.recording?.shareUrl || "n/a"}`);
    console.log(`  cast:  ${result.recording?.castUrl || "n/a"}`);
    console.log(`  gif:   ${result.recording?.gifUrl || "n/a"}`);
    console.log(`  mp4:   ${result.recording?.mp4Url || "n/a"}`);
  }

  console.log("[tr] Done.");
}

async function handleUpload(castFile, options) {
  const resolvedCast = path.resolve(castFile);
  const resolvedGif = options.gif ? path.resolve(options.gif) : undefined;
  const resolvedMp4 = options.mp4 ? path.resolve(options.mp4) : undefined;
  const token = options.token || process.env.TR_ACCESS_TOKEN;
  const server = options.server || process.env.TR_SERVER_URL || "http://localhost:3000";

  const metadata = parseCastMetadata(resolvedCast);

  const result = await uploadArtifacts({
    server,
    token,
    title: options.title,
    castPath: resolvedCast,
    gifPath: resolvedGif,
    mp4Path: resolvedMp4,
    cols: metadata.cols,
    rows: metadata.rows,
    durationSeconds: metadata.durationSeconds
  });

  console.log("[tr] Upload complete:");
  console.log(`  share: ${result.recording?.shareUrl || "n/a"}`);
}

const program = new Command();

program
  .name("tr")
  .description("Terminal Recorder CLI")
  .version("1.0.0");

program
  .command("record")
  .description("Record a terminal session, render artifacts, and optionally upload")
  .option("-o, --output <dir>", "Output directory")
  .option("-t, --title <title>", "Recording title")
  .option("--command <command>", "Command to run non-interactively inside asciinema")
  .option("--server <url>", "Server URL for upload, e.g. https://terminal-recorder.dev")
  .option("--token <token>", "Access token for upload")
  .option("--skip-gif", "Skip GIF rendering")
  .option("--skip-mp4", "Skip MP4 rendering")
  .option("--no-upload", "Only generate local artifacts")
  .action((options) => {
    handleRecord(options).catch((error) => {
      console.error(`[tr] ${error.message}`);
      process.exit(1);
    });
  });

program
  .command("upload <castFile>")
  .description("Upload existing recording artifacts")
  .option("-t, --title <title>", "Recording title")
  .option("--gif <path>", "Optional GIF file path")
  .option("--mp4 <path>", "Optional MP4 file path")
  .option("--server <url>", "Server URL for upload")
  .option("--token <token>", "Access token for upload")
  .action((castFile, options) => {
    handleUpload(castFile, options).catch((error) => {
      console.error(`[tr] ${error.message}`);
      process.exit(1);
    });
  });

program.parse(process.argv);
