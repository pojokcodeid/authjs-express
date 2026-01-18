````markdown
# Express + Auth.js + MySQL Example (ESM) — JWT in HttpOnly Cookie

Perubahan utama:

- JWT disimpan di cookie HttpOnly bernama `token`.
- Cookie di-set pada login (`POST /api/login`) dan dihapus pada logout (`POST /api/logout`).
- Protected route (`GET /api/protected`) otomatis menerima cookie yang dikirim browser dan middleware memverifikasi JWT dari cookie.

Important:

- Karena cookie HttpOnly, client-side JS tidak bisa membaca token (ini keamanan yang baik). Browser akan otomatis melampirkan cookie saat mengakses API di origin yang sama.
- Jika frontend berada di origin berbeda, pastikan mengaktifkan CORS di server dan gunakan fetch/grant credentials dari client (lihat contoh di bawah).

Database setup (sama seperti sebelumnya):

```sql
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
````

Install & run

```bash
npm install
cp .env.example .env
# edit .env (set JWT_SECRET)
node src/index.js
```

API usage (cookie-only authentication)

- Register:
  POST http://localhost:3000/api/register
  Body JSON: { "name": "Alice", "email": "alice@example.com", "password": "secret" }

- Login (sets HttpOnly cookie; response returns user only):
  POST http://localhost:3000/api/login
  Body JSON: { "email": "alice@example.com", "password": "secret" }
  Response: { "user": { "id": ..., "email": "...", "name": "..." } }
  Cookie `token` will be set as HttpOnly.

- Access protected (browser will attach cookie automatically if same-origin or if fetch includes credentials):
  GET http://localhost:3000/api/protected
  Returns user info decoded from JWT.

- Logout:
  POST http://localhost:3000/api/logout
  Removes the `token` cookie.

Examples

- curl (store cookie to file and reuse):

  # login and save cookie

  curl -i -c cookies.txt -X POST -H "Content-Type: application/json" \
   -d '{"email":"alice@example.com","password":"secret"}' \
   http://localhost:3000/api/login

  # use saved cookie to access protected route

  curl -i -b cookies.txt http://localhost:3000/api/protected

- Browser fetch (if API and frontend cross-origin, ensure server CORS allows credentials and set origin accordingly):
  fetch('http://localhost:3000/api/login', {
  method: 'POST',
  credentials: 'include', // important to include cookies
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'alice@example.com', password: 'secret' })
  });

  fetch('http://localhost:3000/api/protected', {
  credentials: 'include'
  }).then(r => r.json()).then(console.log);

Notes & next steps

- If your frontend is on a different origin, enable CORS and set `credentials: true` on the server, and call fetch with `credentials: 'include'`. Example CORS package usage can be added if dibutuhkan.
- Pastikan `JWT_SECRET` kuat dan server berjalan di HTTPS saat `secure: true` dipakai pada cookie (production).

```

```
