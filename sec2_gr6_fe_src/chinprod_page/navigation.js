/** เปิด/ปิดเมนูนำทางแบบยุบได้เมื่อ DOM พร้อม โดยคง aria-expanded ให้ตรงกับสถานะ */
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('menu-toggle');
  const navigation = document.getElementById('nav-links');
  if (!toggle || !navigation) return;

  /** สลับสถานะ aria-expanded และคลาสแสดงเมนูเมื่อผู้ใช้กดปุ่มเมนู */
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    navigation.classList.toggle('show', !expanded);
  });
});
