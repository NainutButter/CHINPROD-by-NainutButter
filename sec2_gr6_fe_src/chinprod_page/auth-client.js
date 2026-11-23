/** รวมการเรียก endpoint สำหรับยืนยันตัวตนและเผยแพร่เมธอดใช้งานบน window */
(function () {
  /**
   * ส่งคำขอยืนยันตัวตนไปยังเซิร์ฟเวอร์และคืน payload.data
   * @param {string} url เส้นทาง API สำหรับการยืนยันตัวตน
   * @param {object} [options={}] เมธอด HTTP และข้อมูล body ที่จะส่ง
   * @returns {Promise<*>} ข้อมูลผู้ใช้หรือผลลัพธ์ของการดำเนินการ หรือ null เมื่อได้สถานะ 204
   * @throws {Error} เมื่อเชื่อมต่อไม่ได้ เซิร์ฟเวอร์ตอบไม่ถูกต้อง หรือคำขอไม่สำเร็จ
   * มีผลข้างเคียงเรียก fetch แบบ same-origin และส่งข้อมูล body เป็น JSON
   */
  async function request(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        method: options.method || 'POST',
        credentials: 'same-origin',
        headers: options.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' },
        body: options.body === undefined
          ? undefined
          : JSON.stringify(options.body)
      });
    } catch (error) {
      throw new Error('Unable to connect to the server. Please try again.');
    }

    if (response.status === 204) {
      return null;
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new Error('The server returned an invalid response. Please try again.');
    }

    if (!response.ok) {
      throw new Error(
        payload && payload.error && payload.error.message
          ? payload.error.message
          : 'The request could not be completed.'
      );
    }

    return payload.data;
  }

  window.ChinprodAuth = {
    /** อ่านสถานะผู้ใช้ปัจจุบันจาก API และคืน Promise ของข้อมูลผู้ใช้ */
    currentUser: () => request('/api/auth/me', { method: 'GET' }),
    /** ส่ง credentials ไปตรวจสอบและคืน Promise ผลการเข้าสู่ระบบ */
    login: (credentials) => request('/api/auth/login', { body: credentials }),
    /** ส่งคำขอออกจากระบบและคืน Promise ผลการล้าง session */
    logout: () => request('/api/auth/logout', { body: {} }),
    /** ส่งข้อมูลลงทะเบียนและคืน Promise ผลการสร้างบัญชี */
    register: (registration) => request('/api/auth/register', { body: registration })
  };
}());
