/* Bilingual (AR/EN) static site interactions */
(function () {
  "use strict";

  var html = document.documentElement;
  var toggle = document.getElementById("lang-toggle");
  var langLabel = document.getElementById("lang-current");
  var translated = document.querySelectorAll("[data-ar][data-en]");
  var STORAGE_KEY = "site-lang";

  function applyLanguage(lang) {
    var isAr = lang === "ar";
    translated.forEach(function (el) {
      var value = isAr ? el.getAttribute("data-ar") : el.getAttribute("data-en");
      if (value === null) return;

      // Only the two hero headings intentionally contain HTML (<strong>, etc.)
      if (/<[a-z][\s\S]*>/i.test(value) && !/&[a-z]+;/i.test(value)) {
        el.innerHTML = value;
      } else {
        // Decode simple entities such as &amp; without injecting markup.
        var temp = document.createElement("textarea");
        temp.innerHTML = value;
        el.textContent = temp.value;
      }
    });

    document.querySelectorAll("[data-placeholder-ar], [data-placeholder-en]").forEach(function (el) {
      el.placeholder = isAr ? (el.getAttribute("data-placeholder-ar") || "") : (el.getAttribute("data-placeholder-en") || "");
    });

    document.querySelectorAll("[data-alt-ar], [data-alt-en]").forEach(function (el) {
      el.alt = isAr ? (el.getAttribute("data-alt-ar") || "") : (el.getAttribute("data-alt-en") || "");
    });

    html.lang = isAr ? "ar" : "en";
    html.dir = isAr ? "rtl" : "ltr";
    html.setAttribute("dir", isAr ? "rtl" : "ltr");
    langLabel.textContent = isAr ? "EN" : "AR";
    toggle.setAttribute("aria-label", isAr ? "Change language to English" : "تغيير اللغة إلى العربية");
    document.title = isAr ? translatedTitle("ar") : translatedTitle("en");
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.content = isAr ? desc.getAttribute("data-ar") || desc.content : desc.getAttribute("data-en") || desc.content;

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage disabled */ }
  }

  function translatedTitle(lang) {
    var title = document.querySelector("title");
    return (title && title.getAttribute("data-" + lang)) || title.textContent;
  }

  var saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  applyLanguage(saved === "en" || saved === "ar" ? saved : "ar");

  toggle.addEventListener("click", function () {
    applyLanguage(html.lang === "ar" ? "en" : "ar");
  });

  /* ===== Mobile menu ===== */
  var menuToggle = document.getElementById("menu-toggle");
  var nav = document.getElementById("main-nav");

  function closeMenu() {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  menuToggle.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") closeMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });

  /* ===== Active link on scroll ===== */
  var links = Array.prototype.slice.call(nav.querySelectorAll("a"));
  var sections = links
    .map(function (link) { return document.querySelector(link.getAttribute("href")); })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ===== Reveal on scroll ===== */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ===== Contact form (no backend: opens the user's email app) ===== */
  var form = document.getElementById("contact-form");
  var status = document.getElementById("form-status");

  function statusMessage(key) {
    var isAr = html.lang === "ar";
    var messages = {
      invalid: isAr ? "من فضلك املأ كل الحقول بشكل صحيح." : "Please fill in all fields correctly.",
      sending: isAr ? "جارٍ فتح برنامج البريد..." : "Opening your email app...",
      ready: isAr
        ? "تم تجهيز رسالتك. أرسلها من برنامج البريد."
        : "Your message is ready. Send it from your email app."
    };
    return messages[key];
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var fields = ["field-name", "field-email", "field-subject", "field-message"].map(function (id) {
      return document.getElementById(id);
    });
    var valid = true;
    fields.forEach(function (field) {
      var ok = field.checkValidity() && field.value.trim() !== "";
      field.setAttribute("aria-invalid", String(!ok));
      if (!ok) valid = false;
    });

    if (!valid) {
      status.textContent = statusMessage("invalid");
      status.className = "form-status error";
      return;
    }

    var isAr = html.lang === "ar";
    var subject = (isAr ? "طلب استشارة: " : "Consultation request: ") + fields[2].value.trim();
    var body = [
      (isAr ? "الاسم: " : "Name: ") + fields[0].value.trim(),
      (isAr ? "البريد: " : "Email: ") + fields[1].value.trim(),
      "",
      fields[3].value.trim()
    ].join("\n");

    status.textContent = statusMessage("sending");
    status.className = "form-status";
    window.location.href = "mailto:arabacademy723@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    status.textContent = statusMessage("ready");
    status.className = "form-status success";
  });

  /* ===== Registration form (opens a pre-filled Gmail message) ===== */
  var regForm = document.getElementById("register-form");
  var regStatus = document.getElementById("register-status");

  function registerMessage(key) {
    var isAr = html.lang === "ar";
    var messages = {
      invalid: isAr ? "من فضلك املأ كل الحقول بشكل صحيح." : "Please fill in all fields correctly.",
      name: isAr ? "اكتب الاسم رباعياً (اسمين على الأقل)." : "Enter the full name (at least two parts).",
      phone: isAr ? "أدخل رقم هاتف صحيحاً (9 أرقام على الأقل)." : "Enter a valid phone number (at least 9 digits).",
      opened: isAr ? "اتفتحت رسالة Gmail جاهزة — اضغط «إرسال» عشان توصل بياناتك." : "A pre-filled Gmail message is open — press “Send” to deliver your details."
    };
    return messages[key];
  }

  regForm.addEventListener("submit", function (e) {
    e.preventDefault();

    var ids = ["reg-name", "reg-phone", "reg-whatsapp", "reg-qualification", "reg-training"];
    var fields = ids.map(function (id) { return document.getElementById(id); });
    var valid = true;

    fields.forEach(function (field) {
      var ok = field.checkValidity() && field.value.trim() !== "";
      field.setAttribute("aria-invalid", String(!ok));
      if (!ok) valid = false;
    });

    if (!valid) {
      regStatus.textContent = registerMessage("invalid");
      regStatus.className = "form-status error";
      return;
    }

    var name = fields[0].value.trim();
    if (name.split(/\s+/).length < 2) {
      fields[0].setAttribute("aria-invalid", "true");
      regStatus.textContent = registerMessage("name");
      regStatus.className = "form-status error";
      return;
    }

    var phoneDigits = fields[1].value.replace(/\D/g, "");
    var whatsappDigits = fields[2].value.replace(/\D/g, "");
    if (phoneDigits.length < 9 || whatsappDigits.length < 9) {
      regStatus.textContent = registerMessage("phone");
      regStatus.className = "form-status error";
      return;
    }

    var isAr = html.lang === "ar";
    var subject = (isAr ? "طلب تسجيل تدريب - " : "Training registration - ") + name;
    var body = [
      (isAr ? "الاسم الرباعي: " : "Full name: ") + name,
      (isAr ? "رقم الهاتف: " : "Phone number: ") + fields[1].value.trim(),
      (isAr ? "رقم الواتساب: " : "WhatsApp number: ") + fields[2].value.trim(),
      (isAr ? "المؤهل الدراسي: " : "Educational qualification: ") + fields[3].options[fields[3].selectedIndex].text.trim(),
      (isAr ? "نوع الطلب: " : "Request type: ") + fields[4].options[fields[4].selectedIndex].text.trim()
    ].join("\n");

    var gmailUrl = "https://mail.google.com/mail/?view=cm&fs=1&to=arabacademy723@gmail.com&su=" +
      encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

    var opened = window.open(gmailUrl, "_blank");
    if (!opened) window.location.href = gmailUrl;

    regStatus.textContent = registerMessage("opened");
    regStatus.className = "form-status success";
  });

  /* ===== Current year ===== */
  document.getElementById("year").textContent = new Date().getFullYear();
})();
