// ── 가변 값 단일 관리 지점 ─────────────────────────────
// 스토어 URL이 비어 있으면 버튼은 "Coming soon" 비활성 상태.
// 앱 출시 후 여기에 실제 URL만 넣으면 자동 활성화됩니다.
const CONFIG = {
  // QR Scanner (data-store-app 미지정 시 기본값)
  APP_STORE_URL: "", // 예: "https://apps.apple.com/app/id0000000000"
  PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.h1soft.codescanner",

  // 슥캔 (data-store-app="seukscan")
  SEUKSCAN_APP_STORE_URL: "",
  SEUKSCAN_PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.h1soft.scanner",

  // 온글 (data-store-app="ongle")
  ONGLE_APP_STORE_URL: "https://apps.apple.com/app/id6809517375",
  ONGLE_PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.h1soft.hwp",

  // 몽글 (data-store-app="mongle")
  MONGLE_APP_STORE_URL: "https://apps.apple.com/app/id6809419426",
  MONGLE_PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.h1soft.mbti",

  // 스도쿠 보야지 (data-store-app="sudoku")
  SUDOKU_APP_STORE_URL: "https://apps.apple.com/app/id6809524435",
  SUDOKU_PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.h1soft.sudoku",

  // 사각사각 (data-store-app="sagak")
  SAGAK_APP_STORE_URL: "https://apps.apple.com/app/id6809531957",
  SAGAK_PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.h1soft.sagak",

  // 폰 클리너: App Store 및 Google Play 공개 설치 페이지 확인 (2026-10-27).
  CLEANER_APP_STORE_URL: "https://apps.apple.com/app/id6815222629",
  CLEANER_PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.h1soft.cleaner",

  CONTACT_EMAIL: "h1.soft.x001@gmail.com",
};

const STORE_URLS = {
  qr: { appstore: CONFIG.APP_STORE_URL, playstore: CONFIG.PLAY_STORE_URL },
  seukscan: { appstore: CONFIG.SEUKSCAN_APP_STORE_URL, playstore: CONFIG.SEUKSCAN_PLAY_STORE_URL },
  ongle: { appstore: CONFIG.ONGLE_APP_STORE_URL, playstore: CONFIG.ONGLE_PLAY_STORE_URL },
  mongle: { appstore: CONFIG.MONGLE_APP_STORE_URL, playstore: CONFIG.MONGLE_PLAY_STORE_URL },
  sudoku: { appstore: CONFIG.SUDOKU_APP_STORE_URL, playstore: CONFIG.SUDOKU_PLAY_STORE_URL },
  sagak: { appstore: CONFIG.SAGAK_APP_STORE_URL, playstore: CONFIG.SAGAK_PLAY_STORE_URL },
  cleaner: { appstore: CONFIG.CLEANER_APP_STORE_URL, playstore: CONFIG.CLEANER_PLAY_STORE_URL },
};

const DOWNLOAD_LABELS = {
  "en": "Download",
  "ko": "다운로드",
  "ja": "ダウンロード",
  "zh-Hans": "下载",
  "zh-Hant": "下載",
  "de": "Herunterladen",
  "fr": "Télécharger",
  "es": "Descargar",
  "it": "Scarica",
  "pt": "Baixar",
  "ru": "Скачать",
  "pl": "Pobierz",
  "nl": "Downloaden",
  "vi": "Tải xuống",
  "id": "Unduh",
  "tr": "İndir",
  "fa": "دریافت"
};

document.addEventListener("DOMContentLoaded", async () => {
  const { localizeStoreUrl } = await import('./store-links.mjs?v=20260928');
  const lang = document.documentElement.lang;
  const downloadLabel = DOWNLOAD_LABELS[lang] || DOWNLOAD_LABELS[lang.split("-")[0]] || DOWNLOAD_LABELS.en;
  let anyReleased = false;

  // 스토어 버튼
  document.querySelectorAll("[data-store]").forEach((btn) => {
    const app = STORE_URLS[btn.dataset.storeApp] || STORE_URLS.qr;
    const url = app[btn.dataset.store];
    if (!url) return;
    anyReleased = true;
    btn.href = localizeStoreUrl(url, lang);
    btn.classList.remove("is-disabled");
    btn.removeAttribute("aria-disabled");
    btn.removeAttribute("tabindex");
    // 제품별 스타일시트마다 클래스 접두사가 달라서(store-btn / mg-store / sv-store) 둘 다 잡는다
    const sub = btn.querySelector('.store-btn__sub, [class*="store__sub"]');
    if (sub) sub.textContent = downloadLabel;
  });

  // 출시 안내 문구 제거
  if (anyReleased) document.querySelector("[data-store-note]")?.remove();

  // 문의 이메일
  document.querySelectorAll("[data-email]").forEach((el) => {
    el.href = "mailto:" + CONFIG.CONTACT_EMAIL;
    if (el.dataset.email === "text") el.textContent = CONFIG.CONTACT_EMAIL;
  });
});
