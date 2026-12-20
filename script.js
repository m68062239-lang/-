// ===== عناصر الصفحة =====
const button = document.getElementById("toggle");
const message = document.getElementById("message");
const reminder = document.getElementById("reminder");
const duaBox = document.getElementById("dua");
const status = document.getElementById("status");
const cityInput = document.getElementById("city");
const saveCityButton = document.getElementById("saveCity");

let city = localStorage.getItem("city") || "Zagazig";
cityInput.value = city;
// ===== الإعدادات =====
const intervalSeconds = 300;   // للتجربة. غيّرها لـ 300 (كل 5 دقايق)
const duaDelayMinutes = 10;   // الدعاء بيجي بعد الصلاة بكام دقيقة
let reminderTimer = null;
let checkTimer = null;

// ===== بيانات =====
let prayerTimes = {};
const fired = {};

const prayerNames = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء"
};

const duas = [
  "اللهم أعني على ذكرك وشكرك وحسن عبادتك",
  "ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار",
  "اللهم أنت السلام ومنك السلام، تباركت يا ذا الجلال والإكرام",
  "رب اشرح لي صدري ويسر لي أمري",
  "اللهم إني أسألك علماً نافعاً ورزقاً طيباً وعملاً متقبلاً",
  "اللهم اغفر لي ولوالدي وللمؤمنين يوم يقوم الحساب"
];

// ===== مواعيد الصلاة =====
async function loadPrayerTimes() {
  try {
    const url = "https://api.aladhan.com/v1/timingsByCity?city=" + encodeURIComponent(city) + "&country=Egypt&method=5";
    const response = await fetch(url);
    const data = await response.json();
    const times = data.data.timings;

    for (const key in prayerNames) {
      prayerTimes[key] = times[key].slice(0, 5);
    }

    document.getElementById("fajr").textContent = prayerTimes.Fajr;
    document.getElementById("dhuhr").textContent = prayerTimes.Dhuhr;
    document.getElementById("asr").textContent = prayerTimes.Asr;
    document.getElementById("maghrib").textContent = prayerTimes.Maghrib;
    document.getElementById("isha").textContent = prayerTimes.Isha;    status.textContent = "";
  } catch (error) {
    console.log("مشكلة في تحميل المواعيد:", error);
    status.textContent = "تعذّر تحميل مواعيد الصلاة، اتأكد من الإنترنت.";
  }
}

loadPrayerTimes();

// ===== الإشعارات =====
function notify(title, body) {
  if (Notification.permission !== "granted") {
    return;
  }
  try {
    new Notification(title, { body: body });
  } catch (error) {
    console.log("الإشعار فشل:", error);
  }
}

// ===== دوال الوقت =====
function pad(n) {
  return String(n).padStart(2, "0");
}

function timeNow() {
  const d = new Date();
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}

function addMinutes(time, mins) {
  const parts = time.split(":");
  const total = (Number(parts[0]) * 60 + Number(parts[1]) + mins) % (24 * 60);
  return pad(Math.floor(total / 60)) + ":" + pad(total % 60);
}

// ===== فحص وقت الصلاة والدعاء =====
function checkPrayerTimes() {
  const now = timeNow();
  const today = new Date().toDateString();

  for (const key in prayerNames) {
    const time = prayerTimes[key];
    if (!time) continue;

    // 1) وقت الصلاة
    const timeKey = today + key + "time";
    if (now === time && !fired[timeKey]) {
      fired[timeKey] = true;
      notify("حان الآن موعد صلاة " + prayerNames[key], "قم إلى الصلاة 🕌");
      message.textContent = "حان الآن موعد صلاة " + prayerNames[key] + " 🕌";
    }

    // 2) الدعاء بعد الصلاة
    const duaKey = today + key + "dua";
    if (now === addMinutes(time, duaDelayMinutes) && !fired[duaKey]) {
      fired[duaKey] = true;
      const dua = duas[Math.floor(Math.random() * duas.length)];
      notify("دعاء بعد صلاة " + prayerNames[key], dua);
      duaBox.textContent = dua;
    }
  }
}

// ===== التذكير بالصلاة على النبي =====
function showReminder() {
  reminder.textContent = "صلِّ على النبي ﷺ 🤍";
  notify("تذكير", "اللهم صلِّ وسلم على سيدنا محمد ﷺ");

  setTimeout(function () {
    reminder.textContent = "";
  }, 5000);
}

// ===== الزرار =====
button.addEventListener("click", async function () {
  if (reminderTimer === null) {
    if ("Notification" in window) {
      const result = await Notification.requestPermission();

      if (result === "granted") {
        status.textContent = "";
        notify("تم التفعيل ✅", "هيجيلك تذكير بالصلاة على النبي ﷺ");
      } else {
        status.textContent = "الإشعارات مش مسموحة، هيظهر التذكير جوه الصفحة بس.";
      }
    }

    reminderTimer = setInterval(showReminder, intervalSeconds * 1000);
    checkTimer = setInterval(checkPrayerTimes, 20 * 1000);

    message.textContent = "تم تفعيل التنبيهات ✅";
    button.textContent = "إيقاف التنبيهات";
  } else {
    clearInterval(reminderTimer);
    clearInterval(checkTimer);
    reminderTimer = null;
    checkTimer = null;

    message.textContent = "اللهم صلِّ وسلم على سيدنا محمد";
    button.textContent = "فعّل التنبيهات";
  }
});
saveCityButton.addEventListener("click", function () {
  const newCity = cityInput.value.trim();
  if (newCity === "") {
    status.textContent = "اكتب اسم المدينة الأول.";
    return;
  }

  city = newCity;
  localStorage.setItem("city", city);
  loadPrayerTimes();
});
