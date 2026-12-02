"use strict";

const enableButton = document.getElementById("enableNotifications");
const testButton = document.getElementById("testNotification");
const statusText = document.getElementById("notificationStatus");
const soundEnabled = document.getElementById("soundEnabled");

let serviceWorkerRegistration = null;

function setStatus(message) {
  if (statusText) statusText.textContent = message;
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    setStatus("هذا المتصفح لا يدعم تشغيل التطبيق دون اتصال.");
    return null;
  }

  if (!window.isSecureContext) {
    setStatus("يلزم فتح الموقع عبر HTTPS لتفعيل الإشعارات.");
    return null;
  }

  try {
    serviceWorkerRegistration = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
    await navigator.serviceWorker.ready;
    return serviceWorkerRegistration;
  } catch (error) {
    console.error("Service worker registration failed:", error);
    setStatus("تعذر تجهيز خدمة الإشعارات. تحقق من نشر ملف sw.js في المجلد الرئيسي.");
    return null;
  }
}

async function enableNotifications() {
  if (!("Notification" in window)) {
    setStatus("المتصفح لا يدعم الإشعارات.");
    return;
  }

  if (!window.isSecureContext) {
    setStatus("الإشعارات تحتاج إلى اتصال HTTPS. افتح رابط Netlify الآمن.");
    return;
  }

  const registration = await registerServiceWorker();
  if (!registration) return;

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setStatus("تم تفعيل الإشعارات على هذا الجهاز.");
    } else if (permission === "denied") {
      setStatus("تم رفض الإشعارات. غيّر إذن الإشعارات من إعدادات المتصفح.");
    } else {
      setStatus("لم يتم منح إذن الإشعارات بعد.");
    }
  } catch (error) {
    console.error("Notification permission error:", error);
    setStatus("حدث خطأ أثناء طلب إذن الإشعارات.");
  }
}

async function playSound() {
  if (!soundEnabled || !soundEnabled.checked) return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    setStatus("الإشعار متاح، لكن هذا المتصفح لا يدعم صوت التنبيه.");
    return;
  }

  let audioContext;
  try {
    audioContext = new AudioContextClass();
    if (audioContext.state === "suspended") await audioContext.resume();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, audioContext.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.4);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.42);
    oscillator.addEventListener("ended", () => audioContext.close().catch(() => {}), { once: true });
  } catch (error) {
    console.error("Audio playback failed:", error);
    if (audioContext && audioContext.state !== "closed") {
      await audioContext.close().catch(() => {});
    }
  }
}

async function sendTestNotification() {
  if (!("Notification" in window)) {
    setStatus("المتصفح لا يدعم الإشعارات.");
    return;
  }

  if (Notification.permission !== "granted") {
    setStatus("فعّل الإشعارات أولاً، ثم أعد الاختبار.");
    return;
  }

  const registration = serviceWorkerRegistration || await registerServiceWorker();
  if (!registration) return;

  try {
    await registration.showNotification("OTC SIGNALS", {
      body: "هذا إشعار تجريبي لنظام التنبيهات.",
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: "test-notification",
      renotify: false,
      data: { url: "./" }
    });

    await playSound();
    addSignal("EUR/USD OTC", "CALL", "تجريبية");
    setStatus("تم إرسال الإشعار التجريبي بنجاح.");
  } catch (error) {
    console.error("Could not show notification:", error);
    setStatus("تعذر عرض الإشعار. تحقق من أذونات المتصفح.");
  }
}

function addSignal(symbol, direction, type) {
  const container = document.getElementById("signals");
  if (!container) return;

  const emptyMessage = container.querySelector(".empty");
  if (emptyMessage) emptyMessage.remove();

  const signal = document.createElement("article");
  signal.className = "signal";

  const title = document.createElement("strong");
  title.className = direction === "CALL" ? "call" : "put";
  title.textContent = `${symbol} — ${direction}`;

  const detail = document.createElement("p");
  detail.textContent = `مدة الصفقة: 5 دقائق | ${type}`;

  const time = document.createElement("time");
  time.dateTime = new Date().toISOString();
  time.textContent = new Date().toLocaleString("ar");

  signal.append(title, detail, time);
  container.prepend(signal);
}

if (enableButton) enableButton.addEventListener("click", enableNotifications);
if (testButton) testButton.addEventListener("click", sendTestNotification);

(async function initializeApp() {
  if (!("Notification" in window)) {
    setStatus("المتصفح لا يدعم الإشعارات.");
  } else if (Notification.permission === "granted") {
    setStatus("الإشعارات مفعّلة على هذا الجهاز.");
  } else if (Notification.permission === "denied") {
    setStatus("الإشعارات محظورة من إعدادات المتصفح.");
  } else {
    setStatus("الإشعارات غير مفعّلة.");
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    await registerServiceWorker();
  }
})();
