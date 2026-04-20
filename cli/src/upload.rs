use reqwest::blocking::{multipart, Client};
use serde_json::Value;
use std::error::Error;
use std::fs;
use std::path::Path;

type DynError = Box<dyn Error>;

pub struct UploadResult {
    pub share_url: Option<String>,
}

pub fn upload_from_args(args: Vec<String>) -> Result<(), DynError> {
    let mut title: Option<String> = None;
    let mut cast: Option<String> = None;
    let mut gif: Option<String> = None;
    let mut mp4: Option<String> = None;
    let mut api_url = std::env::var("TR_API_URL").unwrap_or_else(|_| "http://localhost:3000".to_string());
    let mut token = std::env::var("TR_ACCESS_TOKEN").ok();

    let mut i = 0usize;
    while i < args.len() {
        match args[i].as_str() {
            "--title" => {
                i += 1;
                title = args.get(i).cloned();
            }
            "--cast" => {
                i += 1;
                cast = args.get(i).cloned();
            }
            "--gif" => {
                i += 1;
                gif = args.get(i).cloned();
            }
            "--mp4" => {
                i += 1;
                mp4 = args.get(i).cloned();
            }
            "--api-url" => {
                i += 1;
                if let Some(value) = args.get(i) {
                    api_url = value.clone();
                }
            }
            "--token" => {
                i += 1;
                token = args.get(i).cloned();
            }
            unknown => {
                eprintln!("Unknown argument: {unknown}");
            }
        }
        i += 1;
    }

    let title = title.ok_or("Missing --title")?;
    let cast = cast.ok_or("Missing --cast")?;
    let token = token.ok_or("Missing token. Set TR_ACCESS_TOKEN or pass --token")?;

    let result = upload_files(
        &api_url,
        &title,
        Path::new(&cast),
        gif.as_deref().map(Path::new),
        mp4.as_deref().map(Path::new),
        &token,
    )?;

    if let Some(share_url) = result.share_url {
        println!("Upload complete: {share_url}");
    } else {
        println!("Upload complete");
    }

    Ok(())
}

pub fn upload_files(
    api_url: &str,
    title: &str,
    cast: &Path,
    gif: Option<&Path>,
    mp4: Option<&Path>,
    token: &str,
) -> Result<UploadResult, DynError> {
    let endpoint = format!("{}/api/upload", api_url.trim_end_matches('/'));

    let mut form = multipart::Form::new().text("title", title.to_string());

    form = form.part(
        "cast",
        multipart::Part::bytes(fs::read(cast)?)
            .file_name(
                cast.file_name()
                    .and_then(|name| name.to_str())
                    .unwrap_or("recording.cast")
                    .to_string(),
            )
            .mime_str("application/asciinema")?,
    );

    if let Some(gif_path) = gif {
        form = form.part(
            "gif",
            multipart::Part::bytes(fs::read(gif_path)?)
                .file_name(
                    gif_path
                        .file_name()
                        .and_then(|name| name.to_str())
                        .unwrap_or("recording.gif")
                        .to_string(),
                )
                .mime_str("image/gif")?,
        );
    }

    if let Some(mp4_path) = mp4 {
        form = form.part(
            "mp4",
            multipart::Part::bytes(fs::read(mp4_path)?)
                .file_name(
                    mp4_path
                        .file_name()
                        .and_then(|name| name.to_str())
                        .unwrap_or("recording.mp4")
                        .to_string(),
                )
                .mime_str("video/mp4")?,
        );
    }

    let client = Client::new();
    let response = client
        .post(endpoint)
        .bearer_auth(token)
        .multipart(form)
        .send()?;

    if !response.status().is_success() {
        let status = response.status();
        let body = response.text().unwrap_or_else(|_| "<no body>".to_string());
        return Err(format!("Upload failed ({status}): {body}").into());
    }

    let payload: Value = response.json()?;
    let share_url = payload
        .get("shareUrl")
        .and_then(|value| value.as_str())
        .map(str::to_string);

    Ok(UploadResult { share_url })
}
