use std::path::{Path, PathBuf};
use std::process::Command;

use anyhow::{Context, Result};

pub struct RecordingArtifacts {
    pub cast_path: PathBuf,
    pub gif_path: Option<PathBuf>,
    pub mp4_path: Option<PathBuf>,
}

pub fn record_session(shell: &str, output_dir: &Path) -> Result<RecordingArtifacts> {
    let stamp = chrono_like_timestamp();
    let cast_path = output_dir.join(format!("session-{}.cast", stamp));
    let gif_path = output_dir.join(format!("session-{}.gif", stamp));
    let mp4_path = output_dir.join(format!("session-{}.mp4", stamp));

    println!("Starting asciinema recording...");
    println!("Exit your shell session with Ctrl-D when done.\n");

    let status = Command::new("asciinema")
        .arg("rec")
        .arg("--overwrite")
        .arg("--command")
        .arg(format!("{} -i", shell))
        .arg(&cast_path)
        .status()
        .context("failed to launch `asciinema` process")?;

    if !status.success() {
        anyhow::bail!("asciinema did not exit successfully");
    }

    let mut rendered_gif = None;
    let mut rendered_mp4 = None;

    let agg_status = Command::new("agg")
        .arg(&cast_path)
        .arg(&gif_path)
        .status();

    match agg_status {
        Ok(status) if status.success() => {
            rendered_gif = Some(gif_path.clone());
            println!("Generated GIF: {}", gif_path.display());
        }
        _ => {
            eprintln!(
                "Skipping GIF render: install `agg` to generate GIF output from asciinema casts."
            );
        }
    }

    if rendered_gif.is_some() {
        let ffmpeg_status = Command::new("ffmpeg")
            .arg("-y")
            .arg("-i")
            .arg(&gif_path)
            .arg("-movflags")
            .arg("+faststart")
            .arg("-pix_fmt")
            .arg("yuv420p")
            .arg(&mp4_path)
            .status();

        match ffmpeg_status {
            Ok(status) if status.success() => {
                rendered_mp4 = Some(mp4_path.clone());
                println!("Generated MP4: {}", mp4_path.display());
            }
            _ => {
                eprintln!("Skipping MP4 render: install ffmpeg to generate MP4 output.");
            }
        }
    }

    println!("Recorded cast: {}", cast_path.display());

    Ok(RecordingArtifacts {
        cast_path,
        gif_path: rendered_gif,
        mp4_path: rendered_mp4,
    })
}

fn chrono_like_timestamp() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};

    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    now.to_string()
}
