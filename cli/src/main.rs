mod recorder;
mod upload;

use std::error::Error;

fn print_help() {
    println!(
        "Terminal Recorder CLI\n\nUsage:\n  tr record --title <title> [--api-url <url>] [--token <token>] [--no-upload]\n  tr upload --title <title> --cast <path> [--gif <path>] [--mp4 <path>] [--api-url <url>] [--token <token>]"
    );
}

fn main() -> Result<(), Box<dyn Error>> {
    let mut args = std::env::args().skip(1);
    let command = args.next();

    match command.as_deref() {
        Some("record") => recorder::record(args.collect()),
        Some("upload") => upload::upload_from_args(args.collect()),
        _ => {
            print_help();
            Ok(())
        }
    }
}
