const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs'); // 密码加密
const session = require('express-session'); // 会话管理
const bodyParser = require('body-parser'); // 解析表单数据
const app = express();
const port = 3000;

// 配置中间件
app.use(bodyParser.urlencoded({ extended: true })); // 解析表单数据
app.use(bodyParser.json()); // 解析JSON数据
app.use(session({
    secret: 'your_secret_key', // 自定义密钥（用于加密会话）
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // 本地开发用false，生产环境需设为true（HTTPS）
}));

// 数据库配置
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '1234',
    database: 'admin_system'
};

// 1. 登录接口（处理前端登录请求）
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    console.log('前端提交的用户名:', username);
    console.log('前端提交的密码:', password); // 应输出"123456"

    try {
        const connection = await mysql.createConnection(dbConfig);
        const [users] = await connection.execute(
            'SELECT * FROM user WHERE username = ?',
            [username]
        );
        connection.end();

        if (users.length === 0) {
            return res.json({ success: false, message: '用户名不存在' });
        }

        const user = users[0];
        console.log('数据库中的密码哈希:', user.password); // 应与新生成的哈希完全一致
        const isPasswordValid = await bcrypt.compare(password, user.password);
        console.log('密码比对结果:', isPasswordValid); // 应为true

        if (!isPasswordValid) {
            return res.json({ success: false, message: '密码错误' });
        }

        req.session.user = { id: user.id, username: user.username };
        return res.json({ success: true, message: '登录成功' });

    } catch (err) {
        console.error('登录失败:', err);
        return res.json({ success: false, message: '服务器错误' });
    }
});

// 2. 注册接口（可选：用于创建测试用户）
app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        // 检查用户名是否已存在
        const [existingUsers] = await connection.execute(
            'SELECT * FROM user WHERE username = ?',
            [username]
        );
        if (existingUsers.length > 0) {
            connection.end();
            return res.json({ success: false, message: '用户名已存在' });
        }

        // 密码加密（10轮哈希）
        const hashedPassword = await bcrypt.hash(password, 10);
        // 插入新用户
        await connection.execute(
            'INSERT INTO user (username, password) VALUES (?, ?)',
            [username, hashedPassword]
        );
        connection.end();

        return res.json({ success: true, message: '注册成功' });
    } catch (err) {
        console.error('注册失败：', err);
        return res.json({ success: false, message: '服务器错误' });
    }
});


// 确保requireLogin中间件明确返回未登录提示
const requireLogin = (req, res, next) => {
    if (req.session.user) {
        next();
    } else {
        res.status(401).json({ success: false, message: '未登录，请先登录' });
    }
};




// 5. 托管静态文件（登录页、单词页等）
app.use(express.static('public'));

// 启动服务
app.listen(port, () => {
    console.log(`服务运行在 http://localhost:${port}`);
});



// 2. 记录用户“已掌握”单词
// 修改server.js中记录“已掌握”单词的接口
app.post('/api/record-learned', requireLogin, async (req, res) => {
    const { userId, wordId, bookId, status } = req.body;

    if (!userId || !wordId || !bookId || status === undefined) {
        return res.json({ success: false, message: '参数不完整' });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        // 关键修改：添加ON DUPLICATE KEY UPDATE处理重复记录
        await connection.execute(
            `INSERT INTO user_learned_word 
       (user_id, word_id, book_id, status, learned_time) 
       VALUES (?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE  -- 当存在重复记录时执行更新
       status = VALUES(status),  -- 更新状态（保持最新状态）
       learned_time = NOW()`,
            [userId, wordId, bookId, status]
    );
        connection.end();
        res.json({ success: true, message: '记录成功' });
    } catch (err) {
        console.error('记录失败：', err);
        res.json({ success: false, message: '服务器错误' });
    }
});

// 新增：获取当前登录用户信息
app.get('/api/user', requireLogin, (req, res) => {
    res.json({
        id: req.session.user.id,
        username: req.session.user.username
    });
});

// filePath: H5/server.js （修改/api/words接口，添加日志）
app.get('/api/words', requireLogin, async (req, res) => {
    try {
        const { bookId } = req.query;
        console.log('接收到的bookId参数：', bookId); // 打印前端传递的bookId

        const connection = await mysql.createConnection(dbConfig);
        let query = 'SELECT id, wordRank, headWord, content, bookId FROM world';
        const params = [];

        if (bookId) {
            query += ' WHERE bookId = ?';
            params.push(bookId);
        }

        const [rows] = await connection.execute(query, params);
        console.log(`根据bookId=${bookId}查询到的单词数量：`, rows.length);
        console.log('查询到的前3个单词的bookId：', rows.slice(0,3).map(w => w.bookId)); // 检查返回的bookId是否正确

        connection.end();
        res.json(rows);
    } catch (err) {
        console.error('获取单词失败：', err);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});

// 单词书列表接口
// 修正后的 /api/books 接口（替换原错误代码）
app.get('/api/books', requireLogin, async (req, res) => {
    try {
        // 正确创建数据库连接（使用已配置的 dbConfig）
        const connection = await mysql.createConnection(dbConfig);
        // 查询 book 表的所有单词书（字段与表结构一致）
        const [rows] = await connection.execute(
            'SELECT id, bookId, title, wordCount, coverUrl FROM book'
        );
        connection.end();
        console.log('查询到的单词书数量：', rows.length);
        res.json(rows); // 返回单词书列表给前端
    } catch (err) {
        console.error('查询单词书失败：', err);
        res.status(500).json({ success: false, message: '加载单词书失败' });
    }
});