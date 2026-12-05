// ============================================================
// Firebase yapılandırması (senin projen)
// ============================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getDatabase, ref, onValue, set, remove, get, child
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey:            "AIzaSyBZVfs24QxwVux7uRC1LCeN2T0Y5vv-oj4",
  authDomain:        "messenger-loop-25432.firebaseapp.com",
  databaseURL:       "https://messenger-loop-25432-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:         "messenger-loop-25432",
  storageBucket:     "messenger-loop-25432.firebasestorage.app",
  messagingSenderId: "862907182195",
  appId:             "1:862907182195:web:5e0f20ee9c19ab61ea8e06"
};

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);

// --- Yönetici Şifresi ---
const ADMIN_PASS = "admin123"; // Buradan değiştir

// --- DOM ---
const adminAuth   = document.getElementById("adminAuth");
const adminPanel  = document.getElementById("adminPanel");
const authBtn     = document.getElementById("authBtn");
const adminPass   = document.getElementById("adminPass");
const authError   = document.getElementById("authError");
const addUserForm = document.getElementById("addUserForm");
const adminCode   = document.getElementById("adminCode");
const adminName   = document.getElementById("adminName");
const adminMsg    = document.getElementById("adminMsg");
const adminUserList = document.getElementById("adminUserList");

// --- Şifre Girişi ---
authBtn.addEventListener("click", tryAuth);
adminPass.addEventListener("keydown", (e) => { if (e.key === "Enter") tryAuth(); });

function tryAuth() {
  authError.textContent = "";
  if (adminPass.value === ADMIN_PASS) {
    adminAuth.classList.add("hidden");
    adminPanel.classList.remove("hidden");
    loadAdminUsers();
    adminCode.focus();
  } else {
    authError.textContent = "Hatalı şifre!";
    adminPass.select();
  }
}

// --- Mesaj gösterimi ---
function showMsg(text, type = "ok") {
  adminMsg.textContent = text;
  adminMsg.style.color = type === "ok" ? "#008069" : "#d93025";
  if (type === "ok") {
    setTimeout(() => { if (adminMsg.textContent === text) adminMsg.textContent = ""; }, 2500);
  }
}

// --- Kullanıcı Ekleme (form submit → Ekle butonu + Enter) ---
addUserForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  adminMsg.textContent = "";

  const code = adminCode.value.trim();
  const name = adminName.value.trim();

  if (!code) { showMsg("Kod gerekli!", "err"); adminCode.focus(); return; }
  if (!name) { showMsg("İsim gerekli!", "err"); adminName.focus(); return; }
  if (!/^[a-zA-Z0-9_-]{3,20}$/.test(code)) {
    showMsg("Kod 3-20 karakter olmalı (harf, rakam, _ -).", "err");
    adminCode.focus();
    return;
  }

  const addBtn = document.getElementById("addUserBtn");
  addBtn.disabled = true;
  addBtn.textContent = "Ekleniyor...";

  try {
    // Aynı kod var mı kontrol et
    const snap = await get(child(ref(db), `users/${code}`));
    if (snap.exists()) {
      showMsg(`"${code}" kodu zaten var!`, "err");
      return;
    }

    await set(ref(db, `users/${code}`), {
      realName: name,
      admin: false,
      createdAt: Date.now()
    });

    showMsg(`✅ "${code}" = ${name} eklendi.`, "ok");
    adminCode.value = "";
    adminName.value = "";
    adminCode.focus();
  } catch (err) {
    console.error(err);
    showMsg("Eklenemedi: " + (err.message || "bilinmeyen hata"), "err");
  } finally {
    addBtn.disabled = false;
    addBtn.textContent = "Ekle";
  }
});

// --- Kullanıcıları Listeleme ---
function loadAdminUsers() {
  onValue(ref(db, "users"), (snap) => {
    const data = snap.val() || {};
    adminUserList.innerHTML = "";

    const codes = Object.keys(data).sort();
    if (codes.length === 0) {
      adminUserList.innerHTML = `<li style="color:#667781;">Henüz kullanıcı yok.</li>`;
      return;
    }

    for (const code of codes) {
      const u = data[code] || {};
      const li = document.createElement("li");
      li.innerHTML = `
        <span><b>${escapeHtml(code)}</b> = ${escapeHtml(u.realName || "?")}
          ${u.admin ? ' <small style="color:#008069;">(admin)</small>' : ""}
        </span>
        <button class="delete-user" data-code="${escapeHtml(code)}" type="button">Sil</button>`;
      adminUserList.appendChild(li);
    }

    adminUserList.querySelectorAll(".delete-user").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const codeToDel = btn.getAttribute("data-code");
        if (!confirm(`"${codeToDel}" kodlu kullanıcıyı silmek istiyor musunuz?`)) return;
        btn.disabled = true;
        try {
          await remove(ref(db, `users/${codeToDel}`));
          showMsg(`🗑️ "${codeToDel}" silindi.`, "ok");
        } catch (err) {
          console.error(err);
          showMsg("Silinemedi: " + (err.message || "hata"), "err");
          btn.disabled = false;
        }
      });
    });
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
