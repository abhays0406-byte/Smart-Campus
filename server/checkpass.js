const bcrypt = require('bcryptjs');

async function main() {
  const hash = '$2b$10$bBOGUwrdVupZWrJGuSjiN.ZmVdMtLJhs5iNSBg3FEjuVDZC6An/yG';
  const result = await bcrypt.compare('admin123', hash);
  console.log('Match:', result);
}

main();
