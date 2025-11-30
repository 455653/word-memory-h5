### 功能场景与需求
在H5项目的search页面实现中英文互译功能：
1. 用户输入框中输入英语内容时，自动翻译成通顺的汉语
2. 用户输入汉语内容时，自动翻译成地道的英语
3. 输入框为空时不发起请求，需前端提示"请输入内容"

### 技术实现规范
- 基于DeepSeek API调用，使用以下代码模板：
```javascript
// 需先安装依赖：npm install openai
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY, // 替换为实际密钥
});

async function translateText(inputText) {
  const completion = await openai.chat.completions.create({
    messages: [
      { role: "system", content: "[系统提示词见下方]" },
      { role: "user", content: inputText }
    ],
    model: "deepseek-chat",
  });
  return completion.choices[0].message.content;
}