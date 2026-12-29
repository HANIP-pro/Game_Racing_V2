# Apexia Grand Endurance 3D — Game Racing V2

Game balap 3D berbasis web menggunakan Three.js dan 5 model mobil `.glb` lokal, lengkap dengan **NOS/Turbo**, **4 Lawan AI**, **pilihan waktu (Pagi / Siang / Sore / Malam)**, **4 cuaca (Cerah / Hujan / Salju / Kabut)**, serta **transmisi Manual & Otomatis (Matic)**.

## Mainkan Langsung
**Klik link berikut untuk langsung bermain:**

**[https://hanip-pro.github.io/Game_Racing_V2/](https://hanip-pro.github.io/Game_Racing_V2/)**

*(Showroom 3D interaktif: [https://hanip-pro.github.io/Game_Racing_V2/showroom.html](https://hanip-pro.github.io/Game_Racing_V2/showroom.html))*

---

## Fitur Utama
- **🌐 Mabar Online Gratis (PeerJS P2P):** Buat room dengan **kode 5 huruf** atau bagikan **link undangan (`?room=KODE`)** untuk balapan bareng 2–5 pemain langsung tanpa akun & tanpa server berbayar. Slot kosong bisa otomatis diisi lawan AI!
- **5 Mobil 3D GLB:** `Valkyrie-X`, `Rosso-Veloce`, `Apex-09`, `Solaris-LMP`, dan `AeroVolt-4WD` (dengan material PBR *clearcoat*, kaca reflektif, serta putaran & belokan roda akurat).
- **4 Lawan AI:** AI murni menjadi pembalap lawan dengan variasi jalur, 3 tingkat kesulitan (**Santai / Pro / Ekstrem**), semburan NOS lawan, kolisi percikan api, dan klasemen langsung (`POS X/5`).
- **NOS / Turbo Boost:** Dorongan kecepatan hingga **440–452 km/j** dengan api knalpot biru ganda, *radial motion blur*, suara turbo sintetis, serta isi ulang lewat **drift** dan **slipstream** di belakang lawan.
- **4 Pilihan Waktu:** **Pagi**, **Siang**, **Sore** (*Golden Hour*), dan **Malam** (langit berbintang, bulan, & sorot lampu depan lebih terang).
- **4 Pilihan Cuaca:** **Cerah**, **Hujan** (rintik hujan + cipratan air), **Bersalju** (salju turun + semprotan salju + grip licin), dan **Berkabut** (kabut tebal dramatis).
- **Transmisi Manual & Matic:** Pilih **Otomatis (Matic)** atau **Manual 7-percepatan** dengan batas RPM, torsi tiap gigi, serta peringatan `SHIFT ↑`.
- **Mode Balap:** **Sprint 6 km**, **1 Lap (30 km)**, dan **Free Drive** (+ **Orbit 3D** untuk melihat peta).

## Kontrol
| Tombol | Fungsi |
| :--- | :--- |
| `W` `A` `S` `D` / Panah | Gas, Belok, Rem / Mundur |
| `Shift` / `N` | Aktifkan **NOS / Turbo** |
| `Q` / `E` *(atau `[` / `]`)* | Turun / Naik Gigi *(Mode Manual)* |
| `G` | Ganti cepat Matic / Manual |
| `Space` | Rem Tangan / Drift *(mengisi NOS)* |
| `C` | Ganti Kamera (`Chase` / `Hood` / `Heli`) |
| `R` | Ulang Balap |
| `ESC` / `P` | Jeda / Menu Utama |

Di perangkat **mobile / sentuh**, tersedia tombol `◀`, `▶`, `NOS`, `REM`, `GAS` serta `G-` / `G+` saat mode Manual aktif.

## Cara Menambah Mobil atau Map Baru (Otomatis Masuk Menu)
Semua daftar mobil dan peta dibaca dari satu file manifest: **`assets/catalog.json`**.

1. **Tambah mobil baru:**
   - Simpan file `.glb` baru ke folder `assets/models/` (menghadap `+Z`, roda `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr`).
   - Tambahkan entri baru ke array `"cars"` di `assets/catalog.json` lalu muat ulang game — mobil otomatis muncul di Menu Pilihan Mobil dan bisa dipakai sebagai lawan AI.
2. **Tambah peta baru:**
   - Tambahkan entri baru ke array `"maps"` di `assets/catalog.json` (lengkap dengan `id`, `name`, `tag`, `defaultTime`, `defaultWeather`, serta opsional `controlPoints` & `sectors`).

## Menjalankan Secara Lokal
```powershell
python serve.py 8080
```
Lalu buka **http://127.0.0.1:8080/**.
