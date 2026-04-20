use chrono::Utc;
use std::env;
use std::error::Error;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

use crate::upload;

type DynError = Box<dyn Error>;

type RecordTuple = (PathBuf, Option<PathBuf>, Option<PathBuf>);

pub fn record(args: Vec<String>) -> Result<(), DynError> {
    let mut title: Option<String> = None;
    let mut api_url = env::var("TR_API_URL").unwrap_or_else(|_| "http://localhost:3000".to_string());
    let mut token = env::var("TR_ACCESS_TOKEN").ok();
    let mut no_upload = false;
    let mut output_dir = PathBuf::from("./recordings");

    let mut i = 0usize;
    while i < args.len() {
        match args[i].as_str() {
            "--title" => {
                i += 1;
                title = args.get(i).cloned();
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
            "--no-upload" => {
                no_upload = true;
            }
            "--output-dir" => {
                i += 1;
                if let Some(value) = args.get(i) {
                    output_dir = PathBuf::from(value);
                }
            }
            unknown => {
                eprintln!("Unknown argument: {unknown}");
            }
        }
        i += 1;
    }

    let title = title.unwrap_or_else(|| "terminal-recorder-session".to_string());

    fs::create_dir_all(&output_dir)?;
    let timestamp = Utc::now().format("%Y%m%d-%H%M%S");
    let slug = title
        .to_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .trim_matches('-')
        .to_string();

    let base_name = if slug.is_empty() {
        format!("session-{timestamp}")
    } else {
        format!("{slug}-{timestamp}")
    };

    let cast_path = output_dir.join(format!("{base_name}.cast"));

    println!("\nRecording terminal to {}", cast_path.display());
    println!("Press Ctrl+D (or type exit) to finish recording.\n");

    run_asciinema_record(&cast_path)?;

    let (cast, gif, mp4) = convert_assets(&cast_path)?;

    println!("\nCreated assets:");
    println!("- {}", cast.display());
    if let Some(gif_path) = &gif {
        println!("- {}", gif_path.display());
    }
    if let Some(mp4_path) = &mp4 {
        println!("- {}", mp4_path.display());
    }

    if no_upload {
        println!("\nUpload skipped (--no-upload).\n");
        return Ok(());
    }

    if let Some(access_token) = token {
        let upload_result = upload::upload_files(
            &api_url,
            &title,
            &cast,
            gif.as_deref(),
            mp4.as_deref(),
            &access_token,
        )?;

        println!("\nUpload complete:");
        if let Some(share_url) = upload_result.share_url {
            let absolute = if share_url.starts_with("http") {
                share_url
            } else {
                format!("{}{}", api_url.trim_end_matches('/'), share_url)
            };
            println!("- Playback page: {absolute}");
        }
    } else {
        println!("\nNo upload token found. Set TR_ACCESS_TOKEN or pass --token to auto-upload.\n");
    }

    Ok(())
}

fn run_asciinema_record(cast_path: &Path) -> Result<(), DynError> {
    let status = Command::new("asciinema")
        .arg("rec")
        .arg(cast_path)
        .status()?;

    if !status.success() {
        return Err("asciinema recording failed".into());
    }

    Ok(())
}

fn convert_assets(cast_path: &Path) -> Result<RecordTuple, DynError> {
    let gif_path = cast_path.with_extension("gif");
    let mp4_path = cast_path.with_extension("mp4");

    let gif = if command_exists("agg") {
        let status = Command::new("agg")
            .arg(cast_path)
            .arg(&gif_path)
            .arg("--theme")
            .arg("dracula")
            .status()?;

        if status.success() {
            Some(gif_path)
        } else {
            None
        }
    } else {
        None
    };

    let mp4 = if let Some(gif_file) = gif.as_ref() {
        if command_exists("ffmpeg") {
            let status = Command::new("ffmpeg")
                .arg("-y")
                .arg("-i")
                .arg(gif_file)
                .arg("-movflags")
                .arg("faststart")
                .arg("-pix_fmt")
                .arg("yuv420p")
                .arg(&mp4_path)
                .status()?;

            if status.success() {
                Some(mp4_path)
            } else {
                None
            }
        } else {
            None
        }
    } else {
        None
    };

    Ok((cast_path.to_path_buf(), gif, mp4))
}

fn command_exists(name: &str) -> bool {
    Command::new("sh")
        .arg("-c")
        .arg(format!("command -v {name} >/dev/null 2>&1"))
        .status()
        .map(|status| status.success())
        .unwrap_or(false)
}
