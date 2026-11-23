/**
 * ห่อ handler ของ Express เพื่อส่งข้อผิดพลาดจาก Promise ไปยัง next
 * รับ handler ที่อาจคืน Promise และคืน middleware ที่เรียก handler ด้วย request, response, next
 * ป้องกัน rejection หลุดจาก pipeline โดยส่ง error ให้ Express จัดการ
 */
function asyncHandler(handler) {
  /**
   * เรียก handler ของ route และส่ง rejection ไปยัง middleware ถัดไป
   * รับ request, response และ next ตามสัญญา Express; ไม่มีค่าที่ส่งกลับให้ผู้ใช้
   */
  return function wrappedHandler(request, response, next) {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

module.exports = { asyncHandler };
