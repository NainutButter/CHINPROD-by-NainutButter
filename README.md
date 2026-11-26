# CHINPROD — วิธีเปิดเว็บไซต์บน Windows

ทำตามทีละข้อจากบนลงล่าง วิธีนี้ใช้ Docker เปิดทั้งเว็บไซต์และฐานข้อมูล ไม่ต้องติดตั้ง Node.js หรือ MySQL ในเครื่อง

> **เวลาเปิดครั้งแรก:** อาจใช้เวลาหลายนาที เพราะ Docker ต้องดาวน์โหลดและสร้างระบบก่อน

## สิ่งที่ต้องมี

1. ติดตั้ง Docker Desktop
2. เปิด Docker Desktop และรอจน Docker Engine พร้อมทำงาน
3. มีโฟลเดอร์โปรเจกต์ `chinprod-app` อยู่ในเครื่อง และเชื่อมต่ออินเทอร์เน็ต

ถ้ายังไม่มี Docker Desktop ให้ติดตั้งจาก [เว็บไซต์ Docker](https://www.docker.com/products/docker-desktop/) ก่อน

## ขั้นตอนเปิดเว็บไซต์

### ขั้นที่ 1 — เปิด PowerShell ในโฟลเดอร์โปรเจกต์

1. เปิด **File Explorer**
2. เข้าโฟลเดอร์ `chinprod-app` ซึ่งเป็นโฟลเดอร์ที่มีไฟล์ `compose.yaml`
3. คลิกแถบที่อยู่ด้านบนของ File Explorer
4. พิมพ์ `powershell` แล้วกด **Enter**

ตรวจว่า PowerShell เปิดอยู่ในโฟลเดอร์ที่ถูกต้อง โดยพิมพ์คำสั่งนี้แล้วกด Enter:

```powershell
Test-Path .\compose.yaml
```

ผลที่ถูกต้องคือ:

```text
True
```

ถ้าได้ `False` แสดงว่าอยู่ผิดโฟลเดอร์ ให้กลับไปเปิด PowerShell จากโฟลเดอร์ที่มี `compose.yaml`

### ขั้นที่ 2 — สร้างไฟล์ตั้งค่า `.env.docker`

คัดลอกคำสั่งต่อไปนี้ทั้งหมดไปวางใน PowerShell แล้วกด Enter:

```powershell
if (-not (Test-Path .\.env.docker)) {
    Copy-Item .\.env.docker.example .\.env.docker
    Write-Output "Created .env.docker"
} else {
    Write-Output ".env.docker already exists; keeping it"
}
```

ข้อความ `Created .env.docker` หมายถึงสร้างไฟล์ใหม่แล้ว ถ้าขึ้น `.env.docker already exists; keeping it` แปลว่ามีไฟล์ตั้งค่าอยู่แล้วและคำสั่งจะไม่เขียนทับไฟล์เดิม

### ขั้นที่ 3 — ตั้งรหัสผ่านและ secret

เปิดไฟล์ตั้งค่าด้วย Notepad:

```powershell
notepad .\.env.docker
```

ไฟล์จะมีข้อความลักษณะนี้:

```dotenv
MYSQL_ROOT_PASSWORD=replace-this-mysql-root-password
MYSQL_USER=chinprod_app
MYSQL_PASSWORD=replace-this-mysql-app-password
ADMIN_USERNAME=admin
ADMIN_PASSWORD=replace-this-admin-password-with-12-plus-characters
ADMIN_EMAIL=admin@example.invalid
SESSION_SECRET=replace-this-with-a-random-secret-at-least-32-characters
```

ให้แก้เฉพาะข้อความ **ด้านขวาของเครื่องหมาย `=`** ในบรรทัดที่มี `replace-this-`:

| ชื่อตัวแปร | ใช้ทำอะไร | ต้องทำอย่างไร |
|---|---|---|
| `MYSQL_ROOT_PASSWORD` | รหัสผ่านผู้ดูแล MySQL | ตั้งรหัสผ่านของคุณเอง |
| `MYSQL_PASSWORD` | รหัสผ่านที่เว็บไซต์ใช้เชื่อมต่อ MySQL | ตั้งอีกค่าหนึ่ง ห้ามใช้ซ้ำกับ `MYSQL_ROOT_PASSWORD` |
| `ADMIN_PASSWORD` | รหัสผ่านสำหรับเข้าหน้า Admin | ตั้งรหัสผ่านยาว 12–72 bytes; ใช้ตัวอักษรภาษาอังกฤษและตัวเลขจะช่วยลดปัญหาการอ่านไฟล์ |
| `SESSION_SECRET` | ใช้ปกป้อง session การเข้าสู่ระบบ | ตั้งข้อความสุ่มที่คาดเดายาก ความยาวอย่างน้อย 32 ตัวอักษร |
| `MYSQL_USER` | ชื่อผู้ใช้ฐานข้อมูลของเว็บไซต์ | ใช้ `chinprod_app` ตามเดิมได้ |
| `ADMIN_USERNAME` | ชื่อผู้ใช้หน้า Admin | ใช้ `admin` ตามเดิมได้ หรือเปลี่ยนเป็นชื่ออื่น |
| `ADMIN_EMAIL` | อีเมลของบัญชี Admin | ใช้ค่าตัวอย่างหรือเปลี่ยนเป็นอีเมลของคุณ |

ตัวอย่าง: ถ้าต้องการเปลี่ยนรหัสผ่าน MySQL ให้คงชื่อ `MYSQL_ROOT_PASSWORD=` ไว้ แล้วแทนเฉพาะข้อความ `replace-this-mysql-root-password` ที่อยู่หลังเครื่องหมาย `=` ด้วยรหัสผ่านของคุณ ทำแบบเดียวกันกับบรรทัดอื่นที่มี `replace-this-`

หลังแก้ครบแล้ว:

1. ใน Notepad คลิก **File > Save**
2. ปิด Notepad
3. อย่าส่งไฟล์ `.env.docker` ให้ผู้อื่น และอย่า commit ไฟล์นี้ขึ้น GitHub เพราะมีรหัสผ่านจริง

> **อย่าใช้ไฟล์ `sec2_gr6_ws_src/.env.example` ในขั้นตอน Docker นี้** ไฟล์นั้นใช้สำหรับการพัฒนาแบบ local คนละการตั้งค่ากับ Docker ใน Docker เว็บไซต์เชื่อมต่อฐานข้อมูลที่ `mysql:3306` และใช้ฐานข้อมูลชื่อ `chinprod` โดย Compose ตั้งค่าให้อัตโนมัติ

> **ถ้าเคยเปิดโปรเจกต์นี้มาก่อน:** Docker เก็บฐานข้อมูลและบัญชี Admin ไว้ใน volumes การแก้ `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD`, `ADMIN_USERNAME` หรือ `ADMIN_PASSWORD` ในไฟล์นี้ไม่ได้เปลี่ยนบัญชีเดิมโดยอัตโนมัติ ค่าดังกล่าวใช้ตอนสร้างฐานข้อมูล/บัญชีครั้งแรกเท่านั้น อย่าลบ volume เพื่อแก้รหัสผ่าน เพราะการลบ volume จะลบข้อมูลทั้งหมด

### ขั้นที่ 4 — เริ่มเว็บไซต์และฐานข้อมูล

ตรวจว่า Docker Desktop เปิดอยู่ แล้วกลับมาที่ PowerShell จากนั้นคัดลอกคำสั่งนี้ไปวางและกด Enter:

```powershell
docker compose --env-file .env.docker up --build -d
```

รอจนคำสั่งทำงานเสร็จ:

- ครั้งแรกอาจมีข้อความดาวน์โหลด image หรือ build หลายบรรทัด เป็นขั้นตอนปกติ
- ถ้าถามยืนยันสิทธิ์จาก Docker Desktop ให้ยืนยันตามหน้าจอ
- ถ้าแสดงข้อความ `error` ให้ดูหัวข้อ **ถ้าเปิดเว็บไม่ได้** ด้านล่าง

### ขั้นที่ 5 — รอให้ระบบพร้อม

ใน PowerShell รัน:

```powershell
docker compose --env-file .env.docker ps
```

จะเห็นรายการบริการ `mysql` และ `app` รอจนสถานะเป็น `healthy` ทั้งคู่

ถ้า `app` แสดง `health: starting` ให้รอประมาณ 10 วินาที แล้วรันคำสั่ง `ps` ซ้ำ:

```powershell
docker compose --env-file .env.docker ps
```

ตรวจการเชื่อมต่อเว็บกับฐานข้อมูลได้โดยเปิดลิงก์นี้:

<http://127.0.0.1:3030/api/health>

ถ้าพร้อมใช้งาน จะเห็นข้อความใกล้เคียงกับ:

```json
{"data":{"status":"ok","database":"connected"}}
```

### ขั้นที่ 6 — เข้าใช้งานเว็บไซต์

เปิดลิงก์ในเบราว์เซอร์:

- [เปิดเว็บไซต์ CHINPROD](http://127.0.0.1:3030)
- [เปิดหน้าเข้าสู่ระบบ Admin](http://127.0.0.1:3030/ChinProd-Admin/login-admin.html)

หน้า Admin ใช้ชื่อและรหัสผ่านที่กำหนดไว้ใน `ADMIN_USERNAME` และ `ADMIN_PASSWORD` ในไฟล์ `.env.docker`

## ถ้าเปิดเว็บไม่ได้

### Docker แจ้งว่า Engine ไม่ทำงาน

เปิด Docker Desktop จาก Start menu แล้วรอให้ Docker Engine พร้อม จากนั้นลองคำสั่งเริ่มระบบอีกครั้ง:

```powershell
docker compose --env-file .env.docker up -d
```

### แจ้งว่าไม่มีค่า environment variable

เปิดไฟล์ตั้งค่าอีกครั้ง:

```powershell
notepad .\.env.docker
```

ตรวจว่าค่าทุกบรรทัดที่ขึ้นต้นด้วย `replace-this-` ถูกแทนแล้ว และไม่มีค่าที่จำเป็นถูกลบ จากนั้นบันทึก แล้วลองเริ่มใหม่:

```powershell
docker compose --env-file .env.docker up -d
```

### เว็บไซต์ยังไม่ตอบสนองหรือบริการไม่เป็น `healthy`

ดูสถานะและข้อความผิดพลาดด้วยคำสั่ง:

```powershell
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs app
docker compose --env-file .env.docker logs mysql
```

ถ้าต้องการเริ่ม container ใหม่โดยไม่ลบข้อมูล:

```powershell
docker compose --env-file .env.docker restart
```

## ปิดเว็บไซต์และเปิดใหม่ภายหลัง

หยุดเว็บไซต์และฐานข้อมูล โดย **เก็บข้อมูลไว้**:

```powershell
docker compose --env-file .env.docker down
```

เปิดขึ้นมาอีกครั้ง:

```powershell
docker compose --env-file .env.docker up -d
```

สินค้าและรูปที่อัปโหลดเก็บใน Docker volumes จึงยังอยู่หลังหยุด container หรือปิด Docker Desktop

> **คำเตือน:** อย่าเติม `-v` ต่อท้ายคำสั่ง `down` หากต้องการเก็บข้อมูลไว้ เพราะ `docker compose down -v` จะลบข้อมูลฐานข้อมูลและรูปที่อัปโหลดทั้งหมด

## ข้อจำกัดของการเปิดแบบนี้

- เว็บไซต์นี้เข้าถึงได้จากเครื่องที่เปิด Docker อยู่เท่านั้นที่ `127.0.0.1:3030` คนอื่นจะเปิดผ่านอินเทอร์เน็ตไม่ได้
- ไฟล์ `sec2_gr6_database.sql` ทำงานตอนสร้าง Docker volume ฐานข้อมูลครั้งแรกเท่านั้น
- ระบบยังไม่มีการชำระเงินออนไลน์และไม่จัดเก็บข้อมูลบัตรเครดิต
- ก่อนนำระบบขึ้นให้คนทั่วไปใช้ ต้องติดตั้ง HTTPS และจัดการ secrets/backup ให้เหมาะสม
