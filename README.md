# Learning Knowledge CRUD

เว็บ CRUD แบบครบชุดด้วย HTML, CSS, JavaScript, Node.js, Express REST API และ SQLite

## วิธีรัน

```bash
npm install
npm start
```

จากนั้นเปิด:

```text
http://localhost:3000
```

## REST API

| Method | Endpoint | ใช้ทำอะไร |
| --- | --- | --- |
| GET | `/api/health` | ตรวจสถานะ API |
| GET | `/api/lessons` | ดึงรายการบทเรียนทั้งหมด |
| GET | `/api/lessons?search=api&category=Backend` | ค้นหาและกรองหมวดหมู่ |
| GET | `/api/lessons/:id` | ดึงบทเรียนตาม id |
| POST | `/api/lessons` | เพิ่มบทเรียน |
| PUT | `/api/lessons/:id` | แก้ไขบทเรียน |
| DELETE | `/api/lessons/:id` | ลบบทเรียน |

ตัวอย่าง body สำหรับ `POST` และ `PUT`:

```json
{
  "title": "REST API เบื้องต้น",
  "category": "Backend",
  "description": "เรียนรู้ endpoint, method, status code และ JSON response",
  "status": "draft"
}
```

ฐานข้อมูลจะถูกสร้างอัตโนมัติเป็นไฟล์ `database.sqlite` เมื่อรัน server ครั้งแรก
