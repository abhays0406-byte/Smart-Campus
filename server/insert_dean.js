const bcrypt = require('bcryptjs')
const fs = require('fs')

async function generate() {
  const hash = await bcrypt.hash('dean@0905', 10)
  const sql = `
INSERT INTO users (name, email, password_hash, role)
VALUES ('Dr. S. S. Chauhan', 'ss.chauhan@smartcampus.com', '${hash}', 'dean')
ON CONFLICT (email) DO NOTHING;
`
  fs.writeFileSync('insert_dean.sql', sql)
  console.log('Done!')
}
generate()
