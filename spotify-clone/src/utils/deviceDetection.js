/**
 * Device & OS detection utilities.
 *
 * Strategy:
 *  1. Prefer the modern `navigator.userAgentData` (Client Hints) when available.
 *  2. Fall back to UA string parsing for cross-browser compatibility.
 *  3. Detect iPadOS 13+ which spoofs as Mac (uses touch + Mac UA).
 */

export const OS = {
  IOS: "iOS",
  IPADOS: "iPadOS",
  ANDROID: "Android",
  WINDOWS: "Windows",
  MAC: "macOS",
  LINUX: "Linux",
  CHROME_OS: "ChromeOS",
  UNKNOWN: "Unknown",
};

export function detectOS() {
  if (typeof navigator === "undefined") return OS.UNKNOWN;

  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";
  const maxTouch = navigator.maxTouchPoints || 0;

  // iPadOS 13+ masquerades as Mac — disambiguate via touch points.
  if (/Mac/i.test(platform) && maxTouch > 1) return OS.IPADOS;

  if (/iPad/i.test(ua)) return OS.IPADOS;
  if (/iPhone|iPod/i.test(ua)) return OS.IOS;
  if (/Android/i.test(ua)) return OS.ANDROID;
  if (/CrOS/i.test(ua)) return OS.CHROME_OS;
  if (/Win(dows|32|64)/i.test(ua)) return OS.WINDOWS;
  if (/Mac(intosh| OS X)/i.test(ua)) return OS.MAC;
  if (/Linux/i.test(ua)) return OS.LINUX;

  return OS.UNKNOWN;
}

export function detectDeviceType() {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet/i.test(ua) || (/Mac/i.test(ua) && navigator.maxTouchPoints > 1))
    return "tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile";
  return "desktop";
}

/** Greeting copy keyed by OS — tone is warm + premium, not corny. */
export function getOSGreeting(os) {
  const map = {
    [OS.IOS]: {
      headline: "Welcome from iPhone",
      sub: "Lossless audio, optimized for iOS.",
      cta: "Continue with Apple",
    },
    [OS.IPADOS]: {
      headline: "Welcome from iPad",
      sub: "Studio-quality sound on the big screen.",
      cta: "Continue with Apple",
    },
    [OS.ANDROID]: {
      headline: "Welcome from Android",
      sub: "Adaptive streaming tuned for your device.",
      cta: "Continue with Google",
    },
    [OS.WINDOWS]: {
      headline: "Welcome to Sonance for Windows",
      sub: "Spatial audio and a redesigned desktop experience.",
      cta: "Continue",
    },
    [OS.MAC]: {
      headline: "Welcome to Sonance for Mac",
      sub: "Built natively for Apple Silicon. Whisper-quiet, gorgeous.",
      cta: "Continue with Apple",
    },
    [OS.LINUX]: {
      headline: "Welcome, Linux friend",
      sub: "Open audio pipelines, low-latency playback.",
      cta: "Continue",
    },
    [OS.CHROME_OS]: {
      headline: "Welcome from ChromeOS",
      sub: "Streamlined for the web. Always in sync.",
      cta: "Continue with Google",
    },
    [OS.UNKNOWN]: {
      headline: "Welcome to Sonance",
      sub: "Premium sound, anywhere you listen.",
      cta: "Get started",
    },
  };
  return map[os] || map[OS.UNKNOWN];
}
