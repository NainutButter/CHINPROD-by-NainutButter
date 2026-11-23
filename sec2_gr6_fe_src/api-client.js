/** สร้างไคลเอนต์ API ส่วนกลางและเผยแพร่เมธอดเรียกใช้ผ่าน window โดยไม่สร้างตัวแปรส่วนกลางอื่น */
(function () {
  /**
   * ส่งคำขอไปยัง API แบบ same-origin และแปลงคำตอบให้อยู่ในรูปข้อมูลที่หน้าเว็บใช้ได้
   * @param {string} url เส้นทางหรือ URL ของปลายทาง API
   * @param {object} [options={}] เมธอด HTTP และ body ที่ต้องการส่ง
   * @returns {Promise<*>} ข้อมูลใน response.data หรือ null เมื่อเซิร์ฟเวอร์ตอบ 204
   * @throws {Error} เมื่อเชื่อมต่อไม่ได้ ตอบ JSON ไม่ถูกต้อง หรือคำขอไม่สำเร็จ
   * มีผลข้างเคียงโดยเรียก fetch พร้อมแนบ credentials และส่ง body เป็น JSON เมื่อกำหนด
   */
  async function request(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        method: options.method || 'GET',
        credentials: 'same-origin',
        headers: options.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' },
        body: options.body === undefined ? undefined : JSON.stringify(options.body)
      });
    } catch (error) {
      throw new Error('Unable to connect to the server. Please try again.');
    }

    if (response.status === 204) return null;
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new Error('The server returned an invalid response. Please try again.');
    }
    if (!response.ok) {
      const requestError = new Error(
        payload && payload.error && payload.error.message
          ? payload.error.message
          : 'The request could not be completed.'
      );
      requestError.status = response.status;
      requestError.code = payload && payload.error ? payload.error.code : 'REQUEST_FAILED';
      throw requestError;
    }
    return payload.data;
  }

  window.ChinprodApi = { request };
}());
