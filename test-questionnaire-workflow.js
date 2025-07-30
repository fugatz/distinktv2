import bcrypt from 'bcrypt';

async function testPasswordHash() {
  const plainPassword = 'password';
  const hash = await bcrypt.hash(plainPassword, 10);
  console.log('Generated hash:', hash);
  
  const isValid = await bcrypt.compare(plainPassword, hash);
  console.log('Hash verification:', isValid);
}

testPasswordHash();