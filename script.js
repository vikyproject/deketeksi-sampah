const URL_MODEL = "https://teachablemachine.withgoogle.com/models/XMHYHDeBs/";

let model, webcam, maxPredictions;
let currentMode = "";

const EMOJI_MAP = {
  biological: "🌿",
  battery: "🔋",
  electronic: "🖥️",
};

async function loadModel() {
  try {
    model = await tmImage.load(
      URL_MODEL + "model.json",
      URL_MODEL + "metadata.json",
    );
    maxPredictions = model.getTotalClasses();
    document.getElementById("status-dot").classList.add("ready");
    document.getElementById("status-text").textContent =
      "Model siap — pilih mode pemindaian";
  } catch (e) {
    document.getElementById("status-text").textContent =
      "Gagal memuat model. Periksa koneksi.";
  }
}
loadModel();

async function switchMode(mode) {
  if (!model) {
    alert("Tunggu hingga model selesai dimuat!");
    return;
  }

  currentMode = mode;
  document
    .querySelectorAll(".tab-btn")
    .forEach((b) => b.classList.remove("active"));
  document.getElementById("btn-" + mode).classList.add("active");

  document.getElementById("webcam-container").style.display = "none";
  document.getElementById("image-preview").style.display = "none";
  document.getElementById("upload-zone").style.display = "none";
  document.getElementById("scan-line").classList.remove("active");

  if (webcam) {
    await webcam.stop();
    webcam = null;
    document.getElementById("webcam-container").innerHTML = "";
  }

  if (mode === "webcam") {
    document.getElementById("webcam-container").style.display = "block";
    document.getElementById("scan-line").classList.add("active");
    updateResult(
      "",
      "Menghidupkan kamera…",
      "Arahkan material sampah ke lensa kamera.",
      "🎥",
      0,
      "",
    );
    setupWebcam();
  } else {
    document.getElementById("upload-zone").style.display = "flex";
    updateResult(
      "",
      "Unggah Gambar",
      "Klik area di atas untuk memilih foto material sampah.",
      "📂",
      0,
      "",
    );
  }
}

async function setupWebcam() {
  webcam = new tmImage.Webcam(320, 320, true);
  await webcam.setup();
  await webcam.play();
  document.getElementById("webcam-container").appendChild(webcam.canvas);
  window.requestAnimationFrame(loopLive);
}

async function loopLive() {
  if (currentMode !== "webcam" || !webcam) return;
  webcam.update();
  await predict(webcam.canvas);
  setTimeout(() => window.requestAnimationFrame(loopLive), 160);
}

function loadImage(event) {
  const img = document.getElementById("image-preview");
  img.src = URL.createObjectURL(event.target.files[0]);
  document.getElementById("upload-zone").style.display = "none";
  img.style.display = "block";
  img.onload = async () => {
    updateResult(
      "",
      "Menganalisis…",
      "Sedang mengekstrak fitur visual dari gambar…",
      "⚙️",
      0,
      "",
    );
    await predict(img);
  };
}

async function predict(input) {
  const preds = await model.predict(input);
  let best = 0,
    idx = 0;
  for (let i = 0; i < maxPredictions; i++) {
    if (preds[i].probability > best) {
      best = preds[i].probability;
      idx = i;
    }
  }
  const name = preds[idx].className;
  const pct = Math.round(best * 100);
  if (pct > 40) kelompokkanSampah(name, pct);
}

function kelompokkanSampah(benda, pct) {
  let kategori, aksi, cssClass, emoji;

  if (benda === "biological") {
    kategori = "ORGANIK";
    aksi =
      "Buang ke tempat sampah HIJAU. Material hayati ini dapat terurai secara alami menjadi kompos.";
    cssClass = "organik-active";
    emoji = "🌿";
  } else if (benda === "battery" || benda === "electronic") {
    kategori = "B3 — BAHAN BERBAHAYA";
    aksi =
      "Buang ke tempat sampah MERAH khusus limbah B3. Jangan campur dengan sampah biasa karena mengandung zat beracun.";
    cssClass = "b3-active";
    emoji = benda === "battery" ? "🔋" : "💻";
  } else {
    kategori = "ANORGANIK";
    aksi = `Buang ke tempat sampah BIRU. Material (${benda}) ini bernilai ekonomis dan dapat didaur ulang kembali.`;
    cssClass = "anorganik-active";
    emoji = "♻️";
  }

  updateResult(benda, kategori, aksi, emoji, pct, cssClass);
}

function updateResult(benda, kategori, aksi, emoji, pct, cssClass) {
  const panel = document.getElementById("result-panel");
  panel.className = "result-panel" + (cssClass ? " " + cssClass : "");

  document.getElementById("result-badge").textContent = emoji;
  document.getElementById("label-benda").innerHTML = benda
    ? `Terdeteksi: <strong>${benda}</strong>`
    : `Terdeteksi: <strong>—</strong>`;
  document.getElementById("label-kategori").textContent = kategori;
  document.getElementById("label-edukasi").textContent = aksi;
  document.getElementById("conf-pct").textContent = pct ? pct + "%" : "—";
  document.getElementById("conf-bar-fill").style.width = pct ? pct + "%" : "0%";
}
