# CHINPROD

เว็บแอป Node.js/Express และ MySQL โดยแยก Frontend, Web Service และไฟล์ฐานข้อมูลตามโครงสร้างสำหรับส่งมอบ

## โครงสร้างโปรเจกต์

- `sec2_gr6_fe_src/` — หน้า HTML, CSS, JavaScript และรูปภาพ/Static Assets
- `sec2_gr6_ws_src/` — Node.js/Express, API, scripts, tests และ `package.json` (ไม่รวม `node_modules`)
- `sec2_gr6_database.sql` — SQL สำหรับสร้าง schema และข้อมูลสินค้าเริ่มต้น 34 รายการ
- `compose.yaml` — เริ่ม MySQL และเว็บแอปด้วย Docker Compose

## เปิดใช้งานด้วย Docker

ต้องติดตั้งและเปิด Docker Desktop ให้สถานะ Engine ทำงานก่อน ขั้นตอนนี้ไม่ต้องติดตั้ง Node.js หรือ MySQL บนเครื่อง

1. เปิด PowerShell ที่โฟลเดอร์โปรเจกต์
2. สร้างไฟล์ค่าลับและแก้ค่าตัวอย่างทั้งหมด:

   ```powershell
   if (-not (Test-Path .env.docker)) { Copy-Item .env.docker.example .env.docker }
   notepad .env.docker
   ```

   กำหนดรหัสผ่าน MySQL ทั้งสองชุด, `ADMIN_PASSWORD` 12 ถึง 72 UTF-8 bytes และ `SESSION_SECRET` แบบสุ่มอย่างน้อย 32 ตัวอักษร ห้ามใช้ค่า `replace-this-...` และห้ามส่งไฟล์ `.env` หรือ `.env.docker` ให้ผู้อื่น เพราะมีค่าลับเฉพาะเครื่อง

3. สร้างและเปิดบริการ:

   ```powershell
   docker compose --env-file .env.docker up --build -d
   ```

4. เปิดเว็บที่ <http://127.0.0.1:3030> และหน้าแอดมินที่ <http://127.0.0.1:3030/ChinProd-Admin/login-admin.html>

   บัญชีแอดมินเริ่มต้นใช้ `ADMIN_USERNAME` และ `ADMIN_PASSWORD` จาก `.env.docker` ส่วน API ตรวจการเชื่อมต่อแอปและ MySQL ได้ที่ <http://127.0.0.1:3030/api/health>

คำสั่งดูสถานะและ log:

```powershell
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs -f app
```

หยุดบริการโดยเก็บข้อมูลไว้:

```powershell
docker compose --env-file .env.docker down
```

ข้อมูล MySQL และรูปที่อัปโหลดเก็บใน Docker volumes และจะอยู่ต่อหลังหยุด/เริ่ม container ใหม่ ไฟล์ SQL จะถูกรันเฉพาะตอนสร้าง volume ฐานข้อมูลครั้งแรก หากต้องการเริ่มฐานใหม่ทั้งหมด ใช้ `docker compose --env-file .env.docker down -v` ได้เฉพาะเมื่อยอมลบข้อมูลฐานข้อมูลและรูปอัปโหลดทั้งหมดแล้ว

Compose เปิดพอร์ตเว็บไว้ที่เครื่องนี้ (`127.0.0.1`) และไม่ได้เปิดพอร์ต MySQL ออกสู่เครื่องภายนอก การตั้งค่า `SESSION_COOKIE_SECURE=false` ใช้สำหรับทดสอบผ่าน HTTP ในเครื่องเท่านั้น หากนำไปวางหลัง HTTPS reverse proxy ให้เปลี่ยนเป็น `true` และตั้งค่า Express `trust proxy` ตาม topology ก่อน deploy

## พัฒนาโดยไม่ใช้ Docker

ใช้ Node.js 20 ขึ้นไป และฐานพัฒนาเดิมที่ตั้งค่าไว้ใน `.env.example` จาก PowerShell:

```powershell
Set-Location .\sec2_gr6_ws_src
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run db:seed-local-auth
npm test
npm start
```

แก้ `.env` ให้ตรงกับ MySQL ของเครื่องก่อนเริ่มแอป คำสั่ง seed ใช้เฉพาะสร้าง registration-owner บนฐาน `chinprod_dev` ที่ว่าง และจะไม่เขียนทับบัญชีเดิม การเริ่ม server ตรวจสอบ schema/ฐานข้อมูล แต่ไม่สร้างหรือแก้ schema ให้อัตโนมัติ การเพิ่ม schema ฝั่ง business ลงในฐานพัฒนาเดิมใช้ `npm run db:migrate-local-business` ซึ่งจำกัดเป้าหมายไว้ที่ `127.0.0.1:3307/chinprod_dev` เท่านั้น สำหรับการติดตั้งใหม่แนะนำให้ใช้ Docker ตามขั้นตอนด้านบน

## API หลัก

ทุก API ตอบ JSON; ข้อผิดพลาดใช้รูปแบบ `{ "error": { "code": "...", "message": "..." } }` และ query ใช้ prepared statements

| Method | Path | สิทธิ์ | หน้าที่ |
|---|---|---|---|
| GET | `/api/health` | สาธารณะ | ตรวจแอปและ MySQL |
| POST | `/api/auth/register` | สาธารณะ | สมัครสมาชิก |
| POST | `/api/auth/login` | สาธารณะ | เข้าสู่ระบบสมาชิก |
| GET | `/api/auth/me` | สมาชิก | ตรวจ session สมาชิก |
| POST | `/api/auth/logout` | สาธารณะ | ออกจากระบบสมาชิก |
| GET | `/api/categories` | สาธารณะ | รายการหมวดหมู่ |
| GET | `/api/products`, `/api/products/:productId` | สาธารณะ | ค้นหาและดูสินค้า |
| POST | `/api/admin/login` | สาธารณะ | เข้าสู่ระบบแอดมิน |
| GET | `/api/admin/me` | แอดมิน | ตรวจ session แอดมิน |
| GET/POST/PATCH/DELETE | `/api/admin/products` | แอดมิน | จัดการสินค้า |
| GET/PATCH/DELETE | `/api/admin/members` | แอดมิน | จัดการสมาชิก |
| GET/POST/PATCH/DELETE | `/api/admin/admins` | แอดมิน | จัดการบัญชีแอดมิน |
| GET | `/api/orders/address` | สมาชิก | อ่านที่อยู่จัดส่ง |
| GET/POST | `/api/orders` | สมาชิก | ดูหรือสร้างคำสั่งซื้อ |

การสั่งซื้อบันทึกสถานะ Pending; ยังไม่ได้เชื่อม Payment Gateway และไม่มีการเก็บข้อมูลบัตรเครดิต ระบบกู้คืนรหัสผ่านยังให้ติดต่อผู้ดูแล

ก่อนเปิดใช้งานจริง ให้ใช้ HTTPS, secrets ที่แข็งแรง, สิทธิ์ฐานข้อมูลเท่าที่จำเป็น, backup และทดสอบกู้คืนข้อมูลก่อน deploy

# CHINPROD-by-NainutButter
