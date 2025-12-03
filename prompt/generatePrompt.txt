### 功能开发需求：完善generate.html页面（单词文章生成功能）

#### 1. 页面定位与核心目标
- 页面路径：H5/public/generate.html
- 核心功能：展示当前登录用户已掌握的单词（`user_learned_word`表中`status=1`的记录），支持勾选5-15个单词后生成包含这些单词的英语小文章及译文，并高亮显示勾选的单词

#### 2. 数据库与接口说明
- 关联表结构：
  - `user_learned_word`表（用户学习记录）：需获取`user_id`「当前登录用户ID」、`word_id`「单词ID」、`book_id`「书籍ID」
  - `world`表（单词详情）：需获取`id`「单词ID」、`headWord`「单词文本」
- 需新增后端接口：
  - 接口1：获取用户已掌握单词列表
    - 路径：`/api/learned-words-list`（GET请求）
    - 参数：无（通过登录状态获取当前用户ID）
    - 返回数据格式：
      ```json
      [
        {
          "word_id": 5,
          "headWord": "handily",
          "book_id": "Level4luan_1"
        }
      ]