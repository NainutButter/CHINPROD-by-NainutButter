/**
 * เลือกฟิลด์สมาชิกที่อนุญาตให้ส่งออกผ่าน API
 * รับแถวสมาชิกจากฐานข้อมูลและคืน object สาธารณะ โดยไม่คัดลอกรหัสผ่านหรือข้อมูลภายใน
 */
function toPublicMember(row) {
  return {
    id: row.Member_Account_ID,
    username: row.Username,
    firstname: row.Firstname,
    lastname: row.LastName,
    email: row.Email,
    phone: row.Phone
  };
}

module.exports = { toPublicMember };
