// No console window beside the game on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;
use tauri::{LogicalSize, PhysicalSize, State, WebviewWindow};

/// The only outside pages the game ever links to.
const HOME: &str = "https://github.com/DanSaren/dawdlemere";
/// The picture at twice its size, with hearts, purse and abilities below it.
const MINI: LogicalSize<f64> = LogicalSize::new(488.0, 446.0);

/// How large the window was before it was made small.
#[derive(Default)]
struct Full(Mutex<Option<PhysicalSize<u32>>>);

/// Opens a link of our own in the system browser.
#[tauri::command]
fn open_link(url: String) -> Result<(), String> {
    if url != HOME && !url.starts_with(&format!("{HOME}/")) {
        return Err("not a Dawdlemere link".into());
    }
    tauri_plugin_opener::open_url(url, None::<&str>).map_err(|e| e.to_string())
}

/// Shrinks the window to the picture and keeps it above the others, or undoes that.
#[tauri::command]
fn set_mini(window: WebviewWindow, full: State<Full>, on: bool) -> Result<(), String> {
    let mut before = full.0.lock().map_err(|e| e.to_string())?;
    let mut change = || -> tauri::Result<()> {
        window.set_always_on_top(on)?;
        if on {
            if before.is_none() {
                *before = Some(window.inner_size()?);
            }
            window.unmaximize()?;
            window.set_size(MINI)
        } else {
            match before.take() {
                Some(size) => window.set_size(size),
                None => window.set_size(LogicalSize::new(1180.0, 820.0)),
            }
        }
    };
    change().map_err(|e| e.to_string())
}

fn main() {
    // The game draws a small flat picture. WebKitGTK's GPU path costs far more memory
    // on machines without a graphics card, and shows an empty window with some NVIDIA
    // drivers, so it stays off unless somebody asks for it.
    #[cfg(target_os = "linux")]
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    tauri::Builder::default()
        .manage(Full::default())
        .invoke_handler(tauri::generate_handler![open_link, set_mini])
        .run(tauri::generate_context!())
        .expect("Dawdlemere could not open its window");
}
