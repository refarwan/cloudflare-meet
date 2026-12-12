# Cloudflare Meet

Aplikasi meeting / video call online berbasis **SvelteKit**, **Cloudflare Workers**, dan **Cloudflare D1** tanpa perlu konfigurasi `.env` tambahan.

## Deploy Mandiri via GitHub (Tanpa Terminal)

1. Push atau fork repository ini ke akun GitHub Anda.
2. Buka **Cloudflare Dashboard → Compute (Workers) → Workers & Pages → Create → Import a repository**.
3. Gunakan pengaturan build berikut:
   - **Build command**: `bun run build`
   - **Deploy command**: `bunx wrangler deploy`
4. Klik **Save and Deploy**.

> Wrangler 4 otomatis membuat database D1 `cf-meet-db` dan mengikatnya ke binding `DB` tanpa konfigurasi manual. Saat aplikasi pertama dibuka, tabel, `jwt_secret`, dan akun admin default (`admin` / `admin123`) otomatis dibuat.

## Pengaturan Cloudflare TURN (Opsional)

Login ke `/login` lalu buka `/dashboard` untuk mengisi `CLOUDFLARE_TURN_TOKEN_ID` dan `CLOUDFLARE_TURN_API_TOKEN` langsung melalui kartu **Pengaturan Cloudflare TURN** (disimpan di database D1).

## Pengembangan Lokal

```bash
bun install
bun run dev
```

Buka `http://localhost:5173/login` — database SQLite D1 lokal otomatis dibuat di `.wrangler/state` via `platformProxy`.

## Perintah Verifikasi

```bash
bun format
bun lint
bun check
bun run build
```
