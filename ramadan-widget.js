/*
 * Ramadan Widget JavaScript
 *
 * This script builds a Ramadan countdown and prayer times slider for Hanau, Germany.
 * It fetches dates and times from the AlAdhan API and displays them in a
 * beautiful interface with daily Dua/verses. Slides can be navigated via
 * touch swipe or navigation buttons. The first slide shows a welcome and
 * instructions, and subsequent slides show the details for each day of
 * Ramadan. The script is designed to be embedded in a div with id
 * "ramadan-widget" and will create all necessary elements inside.
 *
 * To integrate this script:
 * 1. Upload this file to a publicly accessible location (e.g. GitHub Pages).
 * 2. Embed a div with id="ramadan-widget" where you want the widget to appear.
 * 3. Include a script tag referencing the uploaded JavaScript file.
 */

(function() {
  // Configuration for Hanau, Germany and calculation method/school
  const CITY   = "Hanau";
  const COUNTRY= "Germany";
  const METHOD = 3;
  const SCHOOL = 1;

  // Find the root element where the widget will be placed
  const widgetRoot = document.getElementById("ramadan-widget");
  if (!widgetRoot) {
    console.error("Ramadan widget: element with id 'ramadan-widget' not found.");
    return;
  }

  // Inject base HTML structure
  widgetRoot.innerHTML = `
    <div id="ramadan-card" style="
      max-width:520px;margin:20px auto;padding:20px 18px;border-radius:20px;
      background:linear-gradient(135deg,#fff 0%,#F6FCF8 60%,#EAF7EE 100%);
      border:2px solid #4E9A62;box-shadow:0 10px 20px rgba(0,0,0,0.12);
      font-family:system-ui,sans-serif;color:#102015;">
      <div style="text-align:center;margin-bottom:16px">
        <div style="font-size:1.05rem;font-weight:600;direction:rtl;">
          اللَّهُمَّ بَلِّغْنَا رَمَضَان
          <div style="font-size:0.82rem;color:#4F6F56;direction:ltr;">O Allah, lass uns den Ramadan erreichen.</div>
        </div>
        <div style="font-size:1.4rem;font-weight:700;margin-top:6px">🌙 Ramadan – رمضان</div>
        <div style="font-size:0.9rem;color:#4F6F56;margin-top:3px">Countdown & tägliche Gebetszeiten · Hanau (Hessen)</div>
        <div style="font-size:2rem;margin-top:4px">🕋✨</div>
      </div>
      <div style="text-align:center;margin-bottom:14px">
        <strong id="ramadan-date">Lade Ramadan-Daten…</strong>
      </div>
      <div style="margin-bottom:14px;text-align:center">
        <div id="ramadan-progress-label" style="font-size:0.85rem;color:#2f5e3b;margin-bottom:4px">–</div>
        <div style="width:100%;height:12px;background:#D4F0DD;border-radius:10px;overflow:hidden;">
          <div id="ramadan-progress-fill" style="width:0%;height:100%;background:linear-gradient(90deg,#4E9A62,#6ED48A);border-radius:10px;transition:width .5s"></div>
        </div>
      </div>
      <div style="margin-bottom:14px;text-align:center">
        <div style="font-size:0.85rem;color:#2f5e3b;">⏳ Countdown bis Ramadan:</div>
        <div id="ramadan-countdown" style="font-size:0.98rem;font-weight:600;color:#14532d">Lade Countdown…</div>
      </div>
      <div id="ramadan-slide-container"></div>
      <div id="ramadan-nav" style="margin-top:10px;display:flex;flex-wrap:wrap;gap:4px;justify-content:center"></div>
    </div>
  `;

  // Grab dynamic elements
  const slideContainer   = document.getElementById("ramadan-slide-container");
  const navContainer     = document.getElementById("ramadan-nav");
  const ramadanDateEl    = document.getElementById("ramadan-date");
  const countdownEl      = document.getElementById("ramadan-countdown");
  const progressLabelEl  = document.getElementById("ramadan-progress-label");
  const progressFillEl   = document.getElementById("ramadan-progress-fill");

  // Storage for slides and current index
  let slides = [];
  let currentIndex = 0;
  let startDate = null;
  let endDate   = null;

  /**
   * Strip timezone from API time strings.
   * Example: "05:23 (CET)" -> "05:23"
   */
  function stripTime(t) {
    return (t || "").split(" ")[0];
  }

  /**
   * Convert a date string in dd-mm-yyyy to a Date object (local time).
   */
  function toDateDMY(str) {
    const [dd, mm, yyyy] = str.split("-").map(Number);
    return new Date(yyyy, mm - 1, dd);
  }

  /**
   * Build an intro slide object.
   */
  function slideIntro(days, hijriYear, firstG, lastG) {
    return { type: "intro", days, hijri: hijriYear, first: firstG, last: lastG };
  }

  /**
   * Build a day slide object from API data and index.
   */
  function slideDay(entry, idx) {
    const h = entry.date.hijri;
    const g = entry.date.gregorian;
    const t = entry.timings;
    return {
      type: "day",
      n: idx + 1,
      hijri: `${h.day} ${h.month.en} ${h.year}`,
      greg: g.date,
      fajr: stripTime(t.Fajr),
      sunrise: stripTime(t.Sunrise),
      maghrib: stripTime(t.Maghrib),
      isha: stripTime(t.Isha),
      quote: dailyQuotes[idx % dailyQuotes.length]
    };
  }

  /**
   * Render a slide by index into the DOM.
   */
  function renderSlide(index) {
    currentIndex = index;
    const slide  = slides[index];
    slideContainer.innerHTML = "";
    const box = document.createElement("div");
    box.style.cssText = `
      background: #fff;
      border: 1px solid #bbf7d0;
      border-radius: 16px;
      padding: 12px;
      margin-top: 10px;
      box-shadow: 0 6px 12px rgba(0,0,0,0.06);
    `;
    if (slide.type === "intro") {
      box.innerHTML = `
        <div style="font-size:.85rem;font-weight:600;display:flex;justify-content:space-between;margin-bottom:6px">
          <span>🕋 Startseite</span>
          <span>🌙</span>
        </div>
        <div style="font-size:.8rem;color:#4F6F56;margin-bottom:8px">
          Ramadan ${slide.hijri} • ${slide.first} – ${slide.last}<br>
          Insgesamt ${slide.days} Tage
        </div>
        <details open style="margin-bottom:6px;padding:6px;border-radius:10px;border:1px solid #bbf7d0;background:#F6FCF8">
          <summary style="font-weight:600;color:#047857;cursor:pointer">🕌 Hinweise</summary>
          <div style="font-size:.78rem;margin-top:4px;color:#064e3b">
            Nutze die Navigation unten oder wische links/rechts für alle 30 Tage.
          </div>
        </details>
      `;
    } else {
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.85rem;font-weight:600;">
          <span>📅 Tag ${slide.n}</span>
          <span>🌙</span>
        </div>
        <div style="font-size:.78rem;color:#4F6F56;margin-bottom:8px;">
          Greg.: ${slide.greg}<br>
          Hijrī: ${slide.hijri}
        </div>
        <div style="background:#F2FAF4;border-radius:12px;padding:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:.8rem;">
          <div><strong>🌙 Sahur/Fajr:</strong><br>${slide.fajr}</div>
          <div><strong>🌅 Sonnenaufgang:</strong><br>${slide.sunrise}</div>
          <div><strong>🌇 Iftar/Maghrib:</strong><br>${slide.maghrib}</div>
          <div><strong>🌌 ʿIshāʾ:</strong><br>${slide.isha}</div>
        </div>
        <details style="margin-top:10px;padding:6px;border-radius:10px;border:1px solid #bbf7d0;background:#F6FCF8">
          <summary style="font-weight:600;color:#047857;cursor:pointer">📖 Vers / Duʿa</summary>
          <div style="margin-top:6px;font-size:.8rem;color:#064e3b">
            <div style="direction:rtl;font-size:.9rem">${slide.quote.ar}</div>
            <div>${slide.quote.de}</div>
            <div style="font-size:.75rem;color:#6b7280">${slide.quote.src}</div>
          </div>
        </details>
      `;
    }
    slideContainer.appendChild(box);
    updateNavActive();
  }

  /**
   * Update the active state of navigation buttons based on currentIndex.
   */
  function updateNavActive() {
    navContainer.querySelectorAll("button").forEach(btn => {
      const idx = Number(btn.dataset.index);
      const active = idx === currentIndex;
      btn.style.background = active ? "#22c55e" : "#fff";
      btn.style.color      = active ? "#064e3b" : "#047857";
      btn.style.fontWeight = active ? "700" : "400";
    });
  }

  /**
   * Update the countdown and progress bar.
   */
  function updateCountdown() {
    if (!startDate || !endDate) return;
    const now = new Date();
    if (now < startDate) {
      const diff = startDate - now;
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff / 3600000) % 24);
      const m = Math.floor((diff / 60000) % 60);
      const s = Math.floor((diff / 1000) % 60);
      countdownEl.textContent = `${d} Tage, ${h} Std, ${m} Min, ${s} Sek`;
      progressLabelEl.textContent = `Noch ${d} Tage bis Ramadan`;
      progressFillEl.style.width = "0%";
    } else if (now >= startDate && now <= endDate) {
      const dayIndex = Math.floor((now - startDate) / 86400000) + 1;
      countdownEl.textContent = "Ramadan läuft – möge Allah es annehmen.";
      progressLabelEl.textContent = `Tag ${dayIndex} von ${slides.length - 1}`;
      const percent = Math.max(0, Math.min(100, Math.round(dayIndex / (slides.length - 1) * 100)));
      progressFillEl.style.width = `${percent}%`;
    } else {
      countdownEl.textContent = "Ramadan ist vorbei.";
      progressLabelEl.textContent = "Ramadan ist vorbei.";
      progressFillEl.style.width = "100%";
    }
  }

  /**
   * Enable swipe navigation for mobile devices.
   */
  function enableSwipe() {
    let startX = null;
    slideContainer.addEventListener("touchstart", e => {
      if (e.touches && e.touches.length) startX = e.touches[0].clientX;
    }, { passive: true });
    slideContainer.addEventListener("touchend", e => {
      if (startX === null) return;
      const endX = e.changedTouches[0].clientX;
      const dx   = endX - startX;
      const threshold = 40;
      if (dx < -threshold && currentIndex < slides.length - 1) {
        renderSlide(currentIndex + 1);
      } else if (dx > threshold && currentIndex > 0) {
        renderSlide(currentIndex - 1);
      }
      startX = null;
    }, { passive: true });
  }

  /**
   * Build navigation buttons for all slides.
   */
  function buildNav() {
    navContainer.innerHTML = "";
    slides.forEach((_, i) => {
      const b = document.createElement("button");
      b.dataset.index = i.toString();
      b.textContent   = i === 0 ? "Start" : i.toString();
      b.style.cssText = `
        border-radius:999px;
        border:1px solid #bbf7d0;
        padding:2px 7px;
        background:#fff;
        color:#047857;
        cursor:pointer;
        font-size:.75rem;
      `;
      b.onclick = () => renderSlide(i);
      navContainer.appendChild(b);
    });
    updateNavActive();
  }

  /**
   * Daily quotes/duas to cycle through.
   * Add or modify entries as desired.
   */
  const dailyQuotes = [
    { ar: "﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾", de: "Wahrlich, im Gedenken Allahs finden die Herzen Ruhe.", src: "13:28" },
    { ar: "﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ﴾", de: "O die ihr glaubt, vorgeschrieben ist euch das Fasten …", src: "2:183" },
    { ar: "﴿وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ﴾", de: "Sucht Hilfe in Geduld und Gebet.", src: "2:45" },
    { ar: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي", de: "O Allah, Du liebst Vergebung – so vergib mir.", src: "Duʿā" },
    { ar: "﴿إِنَّ اللّهَ مَعَ الصَّابِرِينَ﴾", de: "Allah ist mit den Standhaften.", src: "2:153" }
  ];

  /**
   * Main load function: fetch data and build slides.
   */
  (async function loadWidget() {
    try {
      // Determine current Hijri year by converting today's date
      const now   = new Date();
      const dd    = String(now.getDate()).padStart(2, "0");
      const mm    = String(now.getMonth() + 1).padStart(2, "0");
      const yyyy  = now.getFullYear();
      const gToHResponse = await fetch(`https://api.aladhan.com/v1/gToH?date=${dd}-${mm}-${yyyy}`);
      const gToHJson     = await gToHResponse.json();
      if (gToHJson.code !== 200) throw new Error("Fehler bei gToH");
      const hijriYear    = gToHJson.data.hijri.year;

      // Fetch Ramadan calendar for this Hijri year, method and school
      const calResponse  = await fetch(
        `https://api.aladhan.com/v1/hijriCalendarByCity/9/${hijriYear}?city=${CITY}&country=${COUNTRY}&method=${METHOD}&school=${SCHOOL}`
      );
      const calJson      = await calResponse.json();
      if (calJson.code !== 200) throw new Error("Fehler bei hijriCalendarByCity");
      const days = calJson.data;
      if (!days || !days.length) throw new Error("Keine Ramadan-Daten gefunden");

      // Define start and end dates for countdown/progress
      const firstDay = days[0];
      const lastDay  = days[days.length - 1];
      const firstG   = firstDay.date.gregorian.date;
      const lastG    = lastDay.date.gregorian.date;
      startDate      = toDateDMY(firstG);
      endDate        = toDateDMY(lastG);
      ramadanDateEl.textContent = `Ramadan ${hijriYear} • ${firstG} – ${lastG}`;

      // Build slides
      slides = [];
      slides.push(slideIntro(days.length, hijriYear, firstG, lastG));
      days.forEach((entry, idx) => slides.push(slideDay(entry, idx)));

      // Build navigation
      buildNav();
      // Render first slide (start)
      renderSlide(0);
      // Enable swipe navigation
      enableSwipe();
      // Start countdown updates
      updateCountdown();
      setInterval(updateCountdown, 1000);
    } catch (error) {
      console.error(error);
      ramadanDateEl.textContent = "Fehler beim Laden der Ramadan-Daten.";
      countdownEl.textContent   = "–";
      progressLabelEl.textContent= "–";
      progressFillEl.style.width = "0%";
      slideContainer.innerHTML   = "<div>Fehler beim Laden der Ramadan-Daten.</div>";
    }
  })();
})();