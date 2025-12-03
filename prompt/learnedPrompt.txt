### 功能开发需求：完善learned.html页面（查询学过单词功能）

#### 1. 页面定位与核心功能
- 页面路径：H5/public/learned.html
- 功能目标：展示用户已掌握的单词列表（从数据库user_learned_word表查询），支持排序筛选，点击单词可跳转到详情页

#### 2. 数据交互逻辑
- 数据来源：通过后端接口查询user_learned_word表，关联word表获取单词详情（需包含id、headWord、bookId等核心字段）
- 接口要求：
  - 需携带当前登录用户ID（通过/api/user接口获取）
  - 支持排序参数（sortType）：
    - 时间顺序（默认，sortType=time_asc）
    - 时间逆序（sortType=time_desc）
    - 字母顺序（按headWord正序，sortType=letter_asc）
    - 字母逆序（按headWord倒序，sortType=letter_desc）

#### 3. 页面UI与交互规范
- 保持与现有页面风格一致（参考index.html、home.html的样式规范）：
  - 使用.container类容器
  - 保留返回按钮（.back-btn），点击跳转至/home.html
  - 新增排序筛选区：4个排序按钮（时间正序/逆序、字母正序/逆序），点击切换排序方式并重新加载数据
- 单词列表展示：
  - 采用列表形式展示单词（headWord）
  - 每条记录显示单词文本+学习时间（learned_time）
  - 点击单词项跳转到对应详情页：`http://localhost:3000/index.html?bookId=${单词的bookId}`
- 空状态处理：若用户无已学单词，显示“暂无已学单词”提示

#### 4. 技术实现要点
- 登录验证：复用现有checkLogin()函数，未登录自动跳转至/login.html
- 数据加载流程：
  1. 页面加载完成后先验证登录状态
  2. 获取当前用户ID（通过/api/user接口）
  3. 调用单词查询接口（需后端配合开发，建议路径/api/learned-words），默认按时间顺序加载
  4. 渲染单词列表，绑定排序按钮点击事件（切换sortType参数重新请求数据）
- 跳转逻辑：单词点击事件需携带该单词对应的bookId参数，确保跳转到正确的index.html页面

#### 5. 参考现有代码规范
- 样式类名参考：使用与index.html一致的命名风格（如.word-list、.word-item等）
- 交互逻辑参考：script.js中loadWords()函数的数据加载与渲染模式
- 按钮样式参考：复用.nav-btn类（来自index.html）作为排序按钮样式

#### 6. 示例效果
- 排序按钮组：「时间正序」「时间逆序」「字母A-Z」「字母Z-A」（当前选中状态需视觉区分）
- 单词列表项示例：- 点击"handily"跳转至：http://localhost:3000/index.html?bookId=Level4luan_1（实际bookId取自该单词数据）