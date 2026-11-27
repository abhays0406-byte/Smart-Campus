const bcrypt = require('bcryptjs')
const fs = require('fs')

async function generate() {
  const hash = await bcrypt.hash('director@0905', 10)
  const sql = `INSERT INTO users (name, email, password_hash, role)
VALUES ('Dr. Meenakshi Mazumdar', 'meenakshi.mazumdar@smartcampus.com', '${hash}', 'director')
ON CONFLICT (email) DO NOTHING;`
  fs.writeFileSync('insert_director.sql', sql)
  console.log('Done!')
}
generate()
