use reqwest::redirect::Policy;
use semver::Version;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::io::Write;
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Emitter, WebviewWindow};

pub const VERSION: &str = env!("MERCHANT_UI_VERSION");
const REPOSITORY: &str = "DianNg25/abi-merchant-helper-vi";
const MAX_INSTALLER_SIZE: u64 = 128 * 1024 * 1024;
static INSTALLING: AtomicBool = AtomicBool::new(false);

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    assets: Vec<Asset>,
}

#[derive(Deserialize)]
struct Asset {
    name: String,
    state: String,
    size: u64,
    digest: Option<String>,
}

struct Update {
    version: Version,
    url: String,
    size: u64,
    digest: String,
}

fn authorize(window: &WebviewWindow) -> Result<(), String> {
    let url = window.url().map_err(|error| error.to_string())?;
    if window.label() == "main"
        && url.scheme() == "http"
        && url.host_str() == Some("tauri.localhost")
        && url.path() == "/index.html"
        && url.query() == Some("updates=1")
    {
        Ok(())
    } else {
        Err("Hãy mở mục Cập nhật từ cửa sổ chính.".into())
    }
}

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .user_agent("merchant-helper-vi")
        .connect_timeout(Duration::from_secs(8))
        .timeout(Duration::from_secs(180))
        .redirect(Policy::custom(|redirect| {
            let url = redirect.url();
            if redirect.previous().len() < 5
                && url.scheme() == "https"
                && matches!(url.host_str(), Some("github.com" | "release-assets.githubusercontent.com"))
            {
                redirect.follow()
            } else {
                redirect.error("Unexpected GitHub download redirect")
            }
        }))
        .build()
        .map_err(|error| error.to_string())
}

async fn latest(client: &reqwest::Client) -> Result<Option<Update>, String> {
    let response = client
        .get(format!("https://api.github.com/repos/{REPOSITORY}/releases/latest"))
        .timeout(Duration::from_secs(15))
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|error| error.without_url().to_string())?;
    let release: Release = response.json().await.map_err(|error| error.to_string())?;
    let version = Version::parse(release.tag_name.strip_prefix('v').ok_or("Tag phiên bản không hợp lệ.")?)
        .map_err(|error| error.to_string())?;
    let current = Version::parse(VERSION).map_err(|error| error.to_string())?;
    if version <= current {
        return Ok(None);
    }
    let name = format!("Merchant-Helper-Tieng-Viet-{version}-x64-Setup.exe");
    let asset = release
        .assets
        .into_iter()
        .find(|asset| asset.name == name && asset.state == "uploaded")
        .ok_or("Bản phát hành mới chưa có bộ cài Windows x64.")?;
    if !(1..=MAX_INSTALLER_SIZE).contains(&asset.size) {
        return Err("Kích thước bộ cài không hợp lệ.".into());
    }
    let digest = asset
        .digest
        .as_deref()
        .and_then(|digest| digest.strip_prefix("sha256:"))
        .filter(|digest| digest.len() == 64 && digest.bytes().all(|byte| byte.is_ascii_hexdigit()))
        .ok_or("GitHub chưa cung cấp SHA-256 cho bộ cài.")?;
    let url = format!("https://github.com/{REPOSITORY}/releases/download/v{version}/{name}");
    Ok(Some(Update {
        version,
        url,
        size: asset.size,
        digest: digest.to_owned(),
    }))
}

#[tauri::command]
pub async fn check_update(window: WebviewWindow) -> Result<Option<String>, String> {
    authorize(&window)?;
    Ok(latest(&client()?).await?.map(|update| update.version.to_string()))
}

struct InstallGuard;

impl InstallGuard {
    fn acquire() -> Result<Self, String> {
        if INSTALLING.swap(true, Ordering::AcqRel) {
            return Err("Đang tải một bản cập nhật.".into());
        }
        Ok(Self)
    }
}

impl Drop for InstallGuard {
    fn drop(&mut self) {
        INSTALLING.store(false, Ordering::Release);
    }
}

#[tauri::command]
pub async fn install_update(app: AppHandle, window: WebviewWindow, version: String) -> Result<(), String> {
    authorize(&window)?;
    let _install = InstallGuard::acquire()?;
    let client = client()?;
    let update = latest(&client).await?.ok_or("Bạn đã dùng phiên bản mới nhất.")?;
    if update.version.to_string() != version {
        return Err("Phiên bản đã thay đổi. Hãy kiểm tra cập nhật lại.".into());
    }

    let temp = tempfile::Builder::new().prefix("merchant-update-").tempdir().map_err(|error| error.to_string())?;
    let setup = temp.path().join("Merchant-Helper-Update.exe");
    let mut file = std::fs::File::create(&setup).map_err(|error| error.to_string())?;
    let mut response = client.get(&update.url).send().await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|error| error.without_url().to_string())?;
    let mut downloaded = 0u64;
    let mut hash = Sha256::new();
    while let Some(chunk) = response.chunk().await.map_err(|error| error.to_string())? {
        downloaded += chunk.len() as u64;
        if downloaded > update.size {
            return Err("Kích thước tải về không khớp.".into());
        }
        file.write_all(&chunk).map_err(|error| error.to_string())?;
        hash.update(&chunk);
        let _ = window.emit("update-progress", downloaded * 100 / update.size);
    }
    drop(file);

    if downloaded != update.size || !format!("{:x}", hash.finalize()).eq_ignore_ascii_case(&update.digest) {
        return Err("SHA-256 của bộ cài tải về không khớp với GitHub.".into());
    }

    Command::new(&setup)
        .arg(format!("/UPDATE_FROM_PID={}", std::process::id()))
        .spawn()
        .map_err(|error| error.to_string())?;
    let _ = temp.keep();
    app.exit(0);
    Ok(())
}
