// ============================================================
// KONFIGURASI (GANTI URL DI BAWAH INI)
// ============================================================
const GAS_URL = 'https://script.google.com/macros/s/AKfycbwp60rkEUVX94GTizBLXBWS_odCC0YFit3ZXj7x9T16fIzTVJ3iIxNd7e3O3wFgqOQPzg/exec'; 
const API_KEY = 'unikama2026'; 

let currentFileId = null; // Menyimpan ID data untuk update refleksi
let selectedSong = "Jublak-Jublak Suweng";
let mediaRecorder; let audioChunks = []; let recordedBlob = null;

// --- NAVIGASI ---
function nextPage(pageNumber) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    if (pageNumber === 'finish') document.getElementById('page-finish').classList.add('active');
    else document.getElementById('page-' + pageNumber).classList.add('active');
}

function selectSong(songName) {
    selectedSong = songName;
    document.getElementById('song-title-display').innerText = songName;
    nextPage(3);
}

// --- REKAMAN ---
const btnRecord = document.getElementById('btn-record');
const btnStop = document.getElementById('btn-stop');
const btnKirim = document.getElementById('btn-kirim');
const audioPlayer = document.getElementById('audio-player');
const statusRekam = document.getElementById('status-rekam');

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream); audioChunks = [];
        mediaRecorder.ondataavailable = event => audioChunks.push(event.data);
        mediaRecorder.onstop = () => {
            recordedBlob = new Blob(audioChunks, { type: 'audio/webm' });
            audioPlayer.src = URL.createObjectURL(recordedBlob);
            audioPlayer.style.display = 'block';
            statusRekam.innerText = 'Rekaman selesai. Dengarkan dan kirim.';
        };
        mediaRecorder.start(); btnRecord.disabled = true; btnStop.disabled = false;
        statusRekam.innerText = 'Sedang merekam...';
    } catch (err) { statusRekam.innerText = 'Error: ' + err.message; }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop(); mediaRecorder.stream.getTracks().forEach(track => track.stop());
        btnRecord.disabled = false; btnStop.disabled = true;
    }
}

function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject; reader.readAsDataURL(blob);
    });
}

// --- KIRIM DATA (CREATE) ---
async function kirimData() {
    const nama = document.getElementById('input-nama').value.trim();
    const teks = document.getElementById('input-teks').value.trim();
    if (!nama || !teks) return alert('Mohon isi Nama dan Teks Cerita.');
    if (!recordedBlob) return alert('Mohon rekam suara Anda terlebih dahulu.');

    btnKirim.disabled = true; btnKirim.innerText = '⌛ Mengirim...';
    try {
        const audioBase64 = await blobToBase64(recordedBlob);
        const payload = { nama: nama, judul: selectedSong, teks: teks, audioBase64: audioBase64 };
        const response = await fetch(`${GAS_URL}?apiKey=${encodeURIComponent(API_KEY)}`, {
            method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload)
        });
        const result = await response.json();
        if (result.success) {
            alert('✅ Berhasil! Cerita dan rekaman suara Anda telah tersimpan.');
            currentFileId = result.fileId; // SIMPAN FILE ID UNTUK REFLEKSI
            nextPage(7); 
        } else { alert('❌ Gagal: ' + result.message); }
    } catch (err) { alert('❌ Terjadi kesalahan jaringan.'); } 
    finally { btnKirim.disabled = false; btnKirim.innerText = '✈️ Kirim Cerita'; }
}

// --- SIMPAN REFLEKSI (UPDATE) ---
async function simpanRefleksi(refleksi) {
    if (!currentFileId) { nextPage('finish'); return; }
    try {
        await fetch(`${GAS_URL}?apiKey=${encodeURIComponent(API_KEY)}`, {
            method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'update_refleksi', fileId: currentFileId, refleksi: refleksi })
        });
    } catch (e) { console.error('Gagal simpan refleksi:', e); } 
    finally { nextPage('finish'); }
}
