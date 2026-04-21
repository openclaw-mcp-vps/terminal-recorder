use std::path::Path;

use anyhow::{Context, Result};
use reqwest::blocking::{multipart, Client};
use serde::Deserialize;

#[derive(Debug, Deserialize)]
struct UploadAssets {
    cast: String,
    gif: Option<String>,
    mp4: Option<String>,
}

#[derive(Debug, Deserialize)]
struct UploadResponse {
    #[serde(rename = "shareUrl")]
    share_url: String,
    assets: UploadAssets,
}

pub struct UploadResult {
    pub share_url: String,
    pub cast_url: String,
    pub gif_url: Option<String>,
    pub mp4_url: Option<String>,
}

pub fn upload_recording(
    api_url: &str,
    token: &str,
    title: &str,
    cast_path: &Path,
    gif_path: Option<&Path>,
    mp4_path: Option<&Path>,
) -> Result<UploadResult> {
    let client = Client::new();

    let cast_file = multipart::Part::file(cast_path)
        .with_context(|| format!("failed to read cast file: {}", cast_path.display()))?
        .mime_str("application/x-asciicast")?;

    let mut form = multipart::Form::new()
        .text("title", title.to_string())
        .part("cast", cast_file);

    if let Some(path) = gif_path {
        let gif_file = multipart::Part::file(path)
            .with_context(|| format!("failed to read gif file: {}", path.display()))?
            .mime_str("image/gif")?;
        form = form.part("gif", gif_file);
    }

    if let Some(path) = mp4_path {
        let mp4_file = multipart::Part::file(path)
            .with_context(|| format!("failed to read mp4 file: {}", path.display()))?
            .mime_str("video/mp4")?;
        form = form.part("mp4", mp4_file);
    }

    let endpoint = format!("{}/api/upload", api_url.trim_end_matches('/'));

    let response = client
        .post(endpoint)
        .bearer_auth(token)
        .multipart(form)
        .send()
        .context("failed to connect to upload endpoint")?;

    if !response.status().is_success() {
        let status = response.status();
        let body = response.text().unwrap_or_else(|_| "<unreadable body>".to_string());
        anyhow::bail!("upload returned {}: {}", status, body);
    }

    let parsed: UploadResponse = response
        .json()
        .context("failed to parse upload response body")?;

    Ok(UploadResult {
        share_url: parsed.share_url,
        cast_url: parsed.assets.cast,
        gif_url: parsed.assets.gif,
        mp4_url: parsed.assets.mp4,
    })
}
