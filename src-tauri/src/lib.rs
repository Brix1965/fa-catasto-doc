// Fa.Catasto.Doc – Copyright (C) 2026 Giacomo Lombardo Geometra
// SPDX-License-Identifier: GPL-3.0-only (termini aggiuntivi nel file NOTICE)
//! Fa.Catasto.Doc: la logica sta tutta nel frontend (TypeScript); qui si registrano i plugin e
//! l'apertura di file, cartelle e indirizzi con il programma del sistema su Linux.

/// Variabili d'ambiente per un programma esterno lanciato da dentro l'AppImage: tolte le voci che puntano
/// alla cartella dell'AppImage (`APPDIR`). Con quelle il visualizzatore dei PDF o il gestore dei file del
/// sistema caricherebbero le librerie dell'AppImage e non partirebbero («Apri il PDF», «Apri la cartella»).
/// Restituisce, per ogni variabile da cambiare, il nuovo valore (`None` = da togliere).
pub fn ambiente_pulito(variabili: &[(String, String)], appdir: &str) -> Vec<(String, Option<String>)> {
    let mut cambi = Vec::new();
    if appdir.is_empty() {
        return cambi;
    }
    for (nome, valore) in variabili {
        if matches!(nome.as_str(), "APPDIR" | "APPIMAGE" | "ARGV0" | "OWD" | "GDK_BACKEND") {
            cambi.push((nome.clone(), None));
            continue;
        }
        if !valore.contains(appdir) {
            continue;
        }
        let resto: Vec<&str> = valore.split(':').filter(|v| !v.is_empty() && !v.contains(appdir)).collect();
        cambi.push((nome.clone(), if resto.is_empty() { None } else { Some(resto.join(":")) }));
    }
    cambi
}

#[cfg(target_os = "linux")]
fn apri_linux(destinazione: &str) -> Result<(), String> {
    use std::process::{Command, Stdio};
    let appdir = std::env::var("APPDIR").unwrap_or_default();
    let variabili: Vec<(String, String)> = std::env::vars().collect();
    let cambi = ambiente_pulito(&variabili, &appdir);
    let mut ultimo = String::from("nessun programma trovato per aprire file e cartelle (xdg-open)");
    for programma in ["xdg-open", "gio", "gnome-open", "kde-open"] {
        let mut comando = Command::new(programma);
        if programma == "gio" {
            comando.arg("open");
        }
        comando.arg(destinazione).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
        for (nome, valore) in &cambi {
            match valore {
                Some(v) => comando.env(nome, v),
                None => comando.env_remove(nome),
            };
        }
        match comando.spawn() {
            Ok(mut figlio) => {
                // si aspetta il figlio in un filo a parte, per non lasciare processi «zombie»
                std::thread::spawn(move || {
                    let _ = figlio.wait();
                });
                return Ok(());
            }
            Err(e) => ultimo = format!("{programma}: {e}"),
        }
    }
    Err(ultimo)
}

/// Apre un file, una cartella o un indirizzo web con il programma predefinito del sistema.
/// Su Linux lo fa qui (ambiente ripulito dalle variabili dell'AppImage); sugli altri sistemi risponde
/// con un errore e il frontend usa il plugin «opener» come prima.
#[tauri::command]
fn apri_esterno(destinazione: String) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        apri_linux(&destinazione)
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = destinazione;
        Err(String::from("non-linux"))
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![apri_esterno])
        .run(tauri::generate_context!())
        .expect("errore nell'avvio di Fa.Catasto.Doc");
}

#[cfg(test)]
mod tests {
    use super::ambiente_pulito;

    #[test]
    fn toglie_le_voci_dell_appimage() {
        let v = |a: &str, b: &str| (a.to_string(), b.to_string());
        let variabili = vec![
            v("APPDIR", "/tmp/.mount_FaCat1"),
            v("LD_LIBRARY_PATH", "/tmp/.mount_FaCat1/usr/lib:/tmp/.mount_FaCat1/usr/lib/x86_64-linux-gnu"),
            v("PATH", "/tmp/.mount_FaCat1/usr/bin:/usr/local/bin:/usr/bin"),
            v("GTK_PATH", "/tmp/.mount_FaCat1/usr/lib/gtk-3.0"),
            v("GDK_BACKEND", "x11"),
            v("HOME", "/home/utente"),
        ];
        let c = ambiente_pulito(&variabili, "/tmp/.mount_FaCat1");
        let trova = |n: &str| c.iter().find(|(k, _)| k == n).map(|(_, x)| x.clone());
        assert_eq!(trova("LD_LIBRARY_PATH"), Some(None));
        assert_eq!(trova("PATH"), Some(Some("/usr/local/bin:/usr/bin".to_string())));
        assert_eq!(trova("GTK_PATH"), Some(None));
        assert_eq!(trova("GDK_BACKEND"), Some(None));
        assert_eq!(trova("APPDIR"), Some(None));
        assert_eq!(trova("HOME"), None);
        // fuori dall'AppImage non si tocca niente
        assert!(ambiente_pulito(&variabili, "").is_empty());
    }
}
