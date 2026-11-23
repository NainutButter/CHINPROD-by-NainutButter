const imageCatalog = require('./product-image-catalog.json');

/** ทำชื่อหมวดหมู่ให้เป็นตัวพิมพ์เล็กและตัดรูปพหูพจน์ท้ายคำเพื่อใช้เทียบข้อมูล */
function normalizeCategory(value) {
  return String(value || '').trim().toLowerCase().replace(/s$/, '');
}

/**
 * ปรับชื่อสินค้าให้เป็นรูปแบบมาตรฐานสำหรับจับคู่กับ catalog รูป
 * รับชื่อสินค้า; คืนข้อความตัวพิมพ์เล็กที่ตัดวัสดุ/ชนิดเครื่องประดับและเครื่องหมายออก
 */
function normalizeProductName(value) {
  return String(value || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\s*\((?:gold|silver|sliver|solid\s+gold|(?:gold|silver|sliver)\s*(?:&|and)\s*(?:gold|silver|sliver))\)\s*$/i, '')
    .replace(/\b(?:earrings?|necklaces?|bracelets?)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * ตรวจสีจากข้อความชื่อหรือวัสดุ โดยรวมคำสะกด sliver ให้เป็น silver
 * รับข้อความ value; คืน gold, silver, mixed หรือ null เมื่อระบุสีไม่ได้
 */
function variantColor(value) {
  const normalized = String(value || '').toLowerCase().replace(/sliver/g, 'silver');
  const gold = /\bgold\b/.test(normalized);
  const silver = /\bsilver\b/.test(normalized);
  if (gold && silver) return 'mixed';
  if (silver) return 'silver';
  if (gold) return 'gold';
  return null;
}

/**
 * อนุมานสีของสินค้าโดยพิจารณาชื่อ วัสดุ และส่วนรหัสสินค้า
 * รับ object สินค้า; คืนสีมาตรฐานหรือ null หากข้อมูลไม่พอระบุสี
 */
function productColor(product) {
  const nameColor = variantColor(product.name);
  if (nameColor) return nameColor;
  const materialColor = variantColor(product.material);
  if (materialColor) return materialColor;
  const codeColor = String(product.code || '').split('-')[1];
  if (codeColor === 'S') return 'silver';
  if (codeColor === 'G') return 'gold';
  return null;
}

/**
 * จัดอันดับชื่อ variant ให้สีที่ตรงกับสินค้ามาก่อน
 * รับชื่อ variant และสีเป้าหมาย; คืนตัวเลขอันดับสำหรับเรียงลำดับ
 */
function variantRank(variantName, color) {
  const candidateColor = variantColor(variantName);
  if (color === 'mixed') return candidateColor === 'mixed' ? 0 : 1;
  if (color === 'silver') {
    if (candidateColor === 'silver') return 0;
    return candidateColor === 'mixed' ? 1 : 2;
  }
  if (candidateColor === 'gold') return 0;
  return candidateColor === 'mixed' ? 1 : 2;
}

/**
 * ค้นหา gallery รูปของสินค้าใน catalog ตามหมวดหมู่ ชื่อ และสี
 * รับ object สินค้า; คืนอาร์เรย์ path รูปของ variant ที่เหมาะสม หรือ null เมื่อไม่พบ
 * อ่าน catalog ในหน่วยความจำและจัดเรียงตัวเลือกให้ตรงสีก่อน
 */
function resolveProductGallery(product) {
  const category = normalizeCategory(product.category);
  const name = normalizeProductName(product.name);
  if (!category || !name) return null;

  const matches = imageCatalog
    .filter(
      /**
       * เลือกเฉพาะ entry ที่หมวดหมู่และชื่อมาตรฐานตรงกับสินค้า
       * รับ entry หนึ่งรายการ; คืน boolean เพื่อคัดกรอง catalog
       */
      (entry) => normalizeCategory(entry.category) === category
        && normalizeProductName(entry.variantName) === name
    )
    .sort(
      /**
       * เรียง variant ตามความตรงของสี และใช้ชื่อเป็นตัวตัดสินกรณีอันดับเท่ากัน
       * รับรายการ catalog สองรายการ; คืนค่าลบ/ศูนย์/บวกตามสัญญา Array.sort
       */
      (left, right) => {
      const rankDifference = variantRank(left.variantName, productColor(product))
        - variantRank(right.variantName, productColor(product));
      return rankDifference || left.variantName.localeCompare(right.variantName);
      }
    );

  return matches.length ? matches[0].images : null;
}

module.exports = { resolveProductGallery };
