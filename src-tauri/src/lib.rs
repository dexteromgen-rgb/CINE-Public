/// CINE Desktop (Tauri v2) entry point.
///
/// The desktop app wraps the existing Expo web export: the same React
/// Native Web UI, data layer, i18n, watch history and player code that
/// ship on phone/tablet/web. Tauri provides the native window,
/// fullscreen, menus and installers without bundling a second Chromium.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running CINE desktop");
}
