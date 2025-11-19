const bcrypt = require('bcryptjs');

// 定义密码（示例用"123456"，实际可自定义）
const password = '123456';
// 生成加密后的密码（10轮哈希）
const hashedPassword = bcrypt.hashSync(password, 10);

console.log('tom的加密密码:', hashedPassword);
console.log('tony的加密密码:', hashedPassword); // 若两人密码相同，可复用；若不同需分别生成