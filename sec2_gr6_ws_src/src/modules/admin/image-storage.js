const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { AppError } = require('../../errors/app-error');

const PUBLIC_DIRECTORY = path.resolve(__dirname, '..', '..', '..', '..', 'sec2_gr6_fe_src');
const IMAGE_DIRECTORY = path.join(PUBLIC_DIRECTORY, 'uploads', 'products');
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const PLACEHOLDER_IMAGE = '/assets/product-placeholder.svg';

/**
 * ตรวจและจัดเก็บรูปสินค้าที่ส่งมาเป็น data URL หรือคืน path ที่ผ่านการตรวจ
 * รับค่า image และชื่อ field สำหรับข้อความ validation; คืน path สาธารณะหรือ undefined หากไม่มีรูป
 * ตรวจ MIME/signature และขนาดไฟล์ พร้อมสร้างโฟลเดอร์และเขียนไฟล์รูปเมื่อเป็น data URL
 */
async function storeProductImage(value, fieldName) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} must be an image or URL.`);
  }
  if (!value.startsWith('data:')) {
    if (!value.startsWith('/') || value.startsWith('//') || value.includes('..')) {
      throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} must be a local path or uploaded image.`);
    }
    return value;
  }

  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} must be a PNG or JPEG image.`);
  }
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} must be no larger than 5 MB.`);
  }
  const isPng = match[1] === 'png'
    && bytes.length >= 8
    && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = match[1] === 'jpeg'
    && bytes.length >= 3
    && bytes[0] === 0xff
    && bytes[1] === 0xd8
    && bytes[2] === 0xff;
  if (!isPng && !isJpeg) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} does not contain a valid PNG or JPEG image.`);
  }

  const extension = match[1] === 'jpeg' ? 'jpg' : 'png';
  const filename = `${crypto.randomUUID()}.${extension}`;
  await fs.mkdir(IMAGE_DIRECTORY, { recursive: true });
  await fs.writeFile(path.join(IMAGE_DIRECTORY, filename), bytes, { flag: 'wx' });
  return `/uploads/products/${filename}`;
}

/**
 * ลบไฟล์รูปที่อยู่ภายใต้โฟลเดอร์อัปโหลดสินค้าของแอป
 * รับ path รูป; คืน Promise จากการลบ และไม่ทำอะไรหาก path ไม่ใช่ตำแหน่งที่แอปรองรับ
 */
async function removeStoredImage(imagePath) {
  if (typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/products/')) return;
  const filename = path.basename(imagePath);
  await fs.rm(path.join(IMAGE_DIRECTORY, filename), { force: true });
}

module.exports = { PLACEHOLDER_IMAGE, removeStoredImage, storeProductImage };
