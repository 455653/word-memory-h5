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

app.get('/api/words', requireLogin, async (req, res) => {
    console.log('===== 进入/api/words接口 =====');
    console.log('当前登录用户：', req.session.user || '未登录'); // 确认会话是否存在

    try {
        const connection = await mysql.createConnection(dbConfig);
        console.log('数据库连接成功');

        // 执行SQL前，先查询表结构（确认字段存在）
        const [tableDesc] = await connection.execute('DESCRIBE world');
        console.log('world表结构：', tableDesc.map(col => col.Field));

        // 执行单词查询
        const [rows] = await connection.execute('SELECT id, wordRank, headWord, content, bookId FROM world');
        connection.end();

        console.log('查询到单词数量：', rows.length);
        res.json(rows);
    } catch (err) {
        console.error('数据库查询失败（完整错误）：', err);
        res.status(500).json({ success: false, message: '服务器错误', error: err.message });
    }
});



// 5. 托管静态文件（登录页、单词页等）
app.use(express.static('public'));

// 启动服务
app.listen(port, () => {
    console.log(`服务运行在 http://localhost:${port}`);
});



// 1. 获取当前登录用户信息
app.get('/api/words', requireLogin, async (req, res) => {
    const connection = await mysql.createConnection(dbConfig);
    // 新增`id`字段，确保前端能获取单词ID
    const [rows] = await connection.execute('SELECT id, wordRank, headWord, content, bookId FROM world');
    connection.end();
    res.json(rows);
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


// 添加获取单词书列表的接口
// 修改获取单词书列表的接口（适配实际book表结构）
app.get('/api/books', requireLogin, async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        // 实际表字段为：id(主键)、bookId(唯一标识)、title(书名)、wordCount(单词数)、coverUrl(封面)
        const [rows] = await connection.execute(
            'SELECT id, bookId, title, wordCount, coverUrl FROM book'
        );
        connection.end();

        // 无需再查询world表计算单词数（book表已自带wordCount字段）
        res.json(rows);
    } catch (err) {
        console.error('获取单词书失败：', err);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
});


// 修改获取单词的接口，支持按bookId过滤
// 若world.bookId关联的是book表的主键id（而非book表的bookId字段），则无需修改；
// 若关联的是book表的bookId字段，需修改/api/words接口的查询条件：
app.get('/api/words', requireLogin, async (req, res) => {
    try {
        const { bookId } = req.query;
        const connection = await mysql.createConnection(dbConfig);

        let query = 'SELECT id, wordRank, headWord, content, bookId FROM world';
        const params = [];

        if (bookId) {
            query += ' WHERE bookId = ?'; // 若world.bookId对应book.bookId，则直接使用
            // 若world.bookId对应book.id，则无需修改（原逻辑正确）
            params.push(bookId);
        }

        const [rows] = await connection.execute(query, params);
        connection.end();
        res.json(rows);
    } catch (err) {
        // ... 错误处理 ...
        console.error('获取单词失败：', err);
        res.status(500).json({ success: false, message: '服务器错误' });
    }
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