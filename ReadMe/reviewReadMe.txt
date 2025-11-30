### 功能开发需求：完善review.html页面（单词复习功能）

#### 1. 页面定位与核心目标
- 页面路径：H5/public/review.html
- 核心功能：基于用户已掌握单词（`user_learned_word`表中`status=1`的记录）实现默写复习功能，用户需根据音标和翻译填写单词，验证正确后进入下一个，支持提示功能

#### 2. 数据库与接口说明
- 关联表结构：
  - `user_learned_word`表（用户学习记录）：需获取`user_id`「当前登录用户ID」、`word_id`「单词ID」、`book_id`「书籍ID」、`learned_time`「标记时间」
  - `world`表（单词详情）：需获取`id`「单词ID」、`headWord`「单词文本」、`content`「包含音标和翻译的JSON数据」
- 需新增后端接口：
  - 接口路径：`/api/review-words`（GET请求）
  - 参数：无（通过登录状态获取当前用户ID）
  - 返回数据格式（按`learned_time`倒序排列，即由近及远）：
    ```json
    [
      {
        "word_id": 5,
        "headWord": "handily",
        "usphone": "ˈhændɪli", // 来自content.usphone
        "ukphone": "ˈhændɪli", // 来自content.ukphone
        "transCn": "adv. 轻易地；灵巧地" // 来自content.trans[0].tranCn
      }
    ]