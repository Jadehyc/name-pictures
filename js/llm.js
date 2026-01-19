/**
 * DeepSeek API 调用模块
 * 用于生成儿童识字小报的绘图提示词
 */

/**
 * 调用 DeepSeek API 生成完整的绘图提示词
 * @param {string} theme - 主题/场景（如：超市、医院、公园）
 * @param {string} title - 大标题（如：走进超市、快乐医院）
 * @returns {Promise<string>} 完整的绘图提示词（Markdown 格式）
 */
async function generatePrompt(theme, title) {
    console.log('[LLM] 开始生成提示词, 主题:', theme, '标题:', title);

    const systemPrompt = `你是一个儿童识字小报提示词生成专家。

请根据用户提供的主题和标题，生成一份详细的绘图提示词。

要求：
1. 根据主题，自动推理出该场景下最常见的 15-20 个具体名词（包含汉字与拼音）
2. 将这些词汇分类为：核心角色与设施、常见物品/工具、环境与装饰
3. 输出格式必须是纯 Markdown 格式的绘图提示词，不要添加任何解释性文字
4. 使用以下模板结构：

---
# {标题}

## 核心角色与设施
- {词汇1} ({拼音1})
- {词汇2} ({拼音2})
...

## 常见物品/工具
- {词汇3} ({拼音3})
- {词汇4} ({拼音4})
...

## 环境与装饰
- {词汇5} ({拼音5})
- {词汇6} ({拼音6})
...

## 绘图风格要求
儿童插画风格，色彩鲜艳明快，线条简洁流畅，适合3-6岁儿童认知学习。采用扁平化设计，每个物品都有清晰的轮廓和标注。整体布局采用网格状排列，方便儿童阅读和学习。
---

请直接输出上述格式的 Markdown 内容，不要有任何额外的说明文字。`;

    const userPrompt = `主题：${theme}\n标题：${title}\n\n请生成完整的绘图提示词。`;

    console.log('[LLM] 发送请求到 DeepSeek API...');

    const response = await fetch(`${CONFIG.DEEPSEEK.BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CONFIG.DEEPSEEK.API_KEY}`
        },
        body: JSON.stringify({
            model: CONFIG.DEEPSEEK.MODEL,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature: 0.7,
            max_tokens: 2000
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[LLM] 请求失败:', response.status, errorData);
        throw new Error(`DeepSeek API 错误: ${response.status} - ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    console.log('[LLM] 收到响应, usage:', data.usage);

    if (!data.choices || data.choices.length === 0) {
        console.error('[LLM] 响应数据格式错误');
        throw new Error('DeepSeek API 返回数据格式错误');
    }

    const prompt = data.choices[0].message.content;
    console.log('[LLM] 提示词生成成功, 长度:', prompt.length, '字符');
    console.log('[LLM] 提示词预览:', prompt.substring(0, 200) + '...');

    return prompt;
}
