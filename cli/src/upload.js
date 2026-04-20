const fs = require("node:fs");
const path = require("node:path");
const axios = require("axios");
const FormData = require("form-data");

function fileExists(filePath) {
  try {
    fs.accessSync(filePath, fs.constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

async function uploadArtifacts(options) {
  const {
    server,
    token,
    title,
    castPath,
    gifPath,
    mp4Path,
    command,
    cols,
    rows,
    durationSeconds
  } = options;

  if (!token) {
    throw new Error("Missing token. Set --token or TR_ACCESS_TOKEN.");
  }

  if (!castPath || !fileExists(castPath)) {
    throw new Error(`Missing cast file: ${castPath}`);
  }

  const baseUrl = server.endsWith("/") ? server : `${server}/`;
  const uploadUrl = new URL("api/upload", baseUrl).toString();

  const form = new FormData();
  form.append("title", title || path.basename(castPath, path.extname(castPath)));
  form.append("cast", fs.createReadStream(castPath));

  if (gifPath && fileExists(gifPath)) {
    form.append("gif", fs.createReadStream(gifPath));
  }

  if (mp4Path && fileExists(mp4Path)) {
    form.append("mp4", fs.createReadStream(mp4Path));
  }

  if (command) {
    form.append("command", command);
  }

  if (typeof cols === "number") {
    form.append("cols", String(cols));
  }

  if (typeof rows === "number") {
    form.append("rows", String(rows));
  }

  if (typeof durationSeconds === "number") {
    form.append("durationSeconds", String(durationSeconds));
  }

  const response = await axios.post(uploadUrl, form, {
    headers: {
      ...form.getHeaders(),
      authorization: `Bearer ${token}`
    },
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
    timeout: 60000
  });

  return response.data;
}

module.exports = {
  uploadArtifacts
};
