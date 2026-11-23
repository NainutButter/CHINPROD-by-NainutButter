class AppError extends Error {
  /**
   * สร้างข้อผิดพลาดสำหรับส่งสถานะ HTTP และรหัสข้อผิดพลาดเฉพาะของแอป
   * รับ status, code และข้อความ message; สร้าง Error ที่เก็บคุณสมบัติทั้งสามไว้ให้ middleware
   */
  constructor(status, code, message) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

module.exports = { AppError };
