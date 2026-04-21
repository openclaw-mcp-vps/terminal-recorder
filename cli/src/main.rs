mod recorder;
mod upload;

use std::path::PathBuf;

use anyhow::{Context, Result};
use clap::{Parser, Subcommand};

#[derive(Parser, Debug)]
#[command(
    name = "tr",
    version,
    about = "Record terminal sessions and upload them in one command"
)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand, Debug)]
enum Commands {
    Record {
        #[arg(long, help = "Recording title shown in the dashboard")]
        title: Option<String>,

        #[arg(
            long,
            env = "TR_API_URL",
            default_value = "http://localhost:3000",
            help = "Terminal Recorder base URL"
        )]
        api_url: String,

        #[arg(long, env = "TR_API_TOKEN", help = "API token from the dashboard")]
        token: String,

        #[arg(
            long,
            env = "TR_OUTPUT_DIR",
            default_value = "./recordings",
            help = "Local output directory for generated files"
        )]
        output_dir: PathBuf,

        #[arg(
            long,
            env = "SHELL",
            default_value = "/bin/bash",
            help = "Shell used during recording"
        )]
        shell: String,
    },
}

fn main() -> Result<()> {
    let cli = Cli::parse();

    match cli.command {
        Commands::Record {
            title,
            api_url,
            token,
            output_dir,
            shell,
        } => {
            let title = title.unwrap_or_else(|| "Terminal session".to_string());

            std::fs::create_dir_all(&output_dir)
                .with_context(|| format!("failed to create output directory: {}", output_dir.display()))?;

            let artifacts = recorder::record_session(&shell, &output_dir)
                .context("recording failed. Ensure asciinema is installed and available in PATH")?;

            let upload = upload::upload_recording(
                &api_url,
                &token,
                &title,
                &artifacts.cast_path,
                artifacts.gif_path.as_deref(),
                artifacts.mp4_path.as_deref(),
            )
            .context("upload failed")?;

            println!("\nUploaded successfully");
            println!("Share URL: {}", upload.share_url);
            println!("Cast URL: {}", upload.cast_url);
            if let Some(gif_url) = upload.gif_url {
                println!("GIF URL: {}", gif_url);
            }
            if let Some(mp4_url) = upload.mp4_url {
                println!("MP4 URL: {}", mp4_url);
            }
        }
    }

    Ok(())
}
