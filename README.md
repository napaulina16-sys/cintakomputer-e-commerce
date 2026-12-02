# CINTAKOMPUTER E-COMMERCE

buatkan front-end , back-end .  buatkan  menu login, menu dashboard admin ,akun profil , itu semua wajib. hapus kata pkk 2026-2027d digital product project, Bangun aplikasi web e-commerce lengkap (front-end dan back-end) dengan tampilan responsif di HP dan desktop, menggunakan data asli yang tersimpan permanen di database backend (bukan hardcode atau dummy), tanpa menyisipkan kunci rahasia/API key di kode, serta menjaga keamanan akses data antar pengguna. Sertakan fitur register, login, dan logout dengan pembagian peran Admin dan User (User hanya mengelola miliknya dan diblokir masuk ke halaman Admin meski mengetik URL langsung); minimal 2 tabel berelasi (produk dan pesanan) yang tetap ada setelah refresh/login ulang; serta minimal 5 fitur utama berupa CRUD produk (tambah, lihat, ubah, hapus) oleh Admin, pencarian dan filter kategori, keranjang belanja dan pembuatan pesanan oleh User, riwayat dan pembaruan status pesanan, serta dashboard ringkasan Admin (opsional: tambahkan grafik ringkas atau ekspor laporan). Pastikan form menampilkan pesan error atau konfirmasi yang jelas, struktur kode rapi untuk GitHub dan hosting, , dan hapus frasa "pkk 2026-2027d digital product project. uji akun, uji promo , uji pemesanan . membuat tabel terpisah untuk user_roles (bukan menyimpan status is_admin di tabel profil biasa yang bisa dimanipulasi dari sisi client) agar syarat "diblokir masuk ke halaman Admin meski mengetik URL langsung" benar-benar aman di level database.Integrasikan aplikasi ini langsung ke proyek Supabase yang sudah terhubung secara otomatis (jangan gunakan data dummy/mock atau localStorage). 

Buatkan skema database beserta migrasi SQL lengkap di Supabase yang mencakup:

1. Tabel `profiles` (terhubung ke `auth.users`) untuk data pengguna.

2. Tabel `user_roles` yang terpisah untuk menyimpan role (`admin` dan `user`), lengkap dengan trigger otomatis saat registrasi akun baru agar default-nya menjadi `user`, serta function pengecekan role di level database.

3. Tabel `products` (nama, deskripsi, harga, stok, kategori, gambar) dan tabel `orders` beserta `order_items` yang berelasi dengan `auth.users` dan `products`.

4. Aktifkan Supabase Auth (Email & Password) untuk fitur register, login, dan logout.

5. Terapkan aturan Row Level Security (RLS) yang ketat di semua tabel: User biasa hanya bisa membaca produk serta membaca/membuat pesanannya sendiri, sedangkan hanya Admin (diverifikasi melalui tabel `user_roles`) yang bisa melakukan CRUD produk, melihat semua pesanan, dan mengubah status pesanan. Pastikan rute `/admin` terproteksi di sisi frontend maupun backend.

6. Isi (seed) database Supabase dengan beberapa data contoh produk awal secara otomatis agar katalog langsung tampil saat aplikasi pertama kali dibuka.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6c5df036-a7b6-4c99-96c9-bec4d0bb8730).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
