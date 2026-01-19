/**
 * API 配置文件
 *
 * 使用说明：
 * 1. 将 YOUR_DEEPSEEK_API_KEY 替换为你的 DeepSeek API Key
 * 2. 将 YOUR_NANO_BANANA_API_KEY 替换为你的 Nano Banana Pro API Key
 */

const CONFIG = {
    // DeepSeek API 配置
    DEEPSEEK: {
        API_KEY: 'sk-f22929d7375744fdb43a719f280f6593',  // 请替换为实际的 API Key
        BASE_URL: 'https://api.deepseek.com/v1',
        MODEL: 'deepseek-chat'
    },

    // Nano Banana Pro API 配置
    NANO_BANANA: {
        API_KEY: '879ac9e02e4ef1bf4940975766dc009a',  // 请替换为实际的 API Key
        BASE_URL: 'https://api.kie.ai/api/v1/jobs',
        MODEL: 'nano-banana-pro'
    },

    // 轮询配置
    POLLING: {
        INTERVAL: 3000,    // 每 3 秒轮询一次
        MAX_ATTEMPTS: 100  // 最多轮询 100 次（约 5 分钟）
    },

    // 图片生成配置
    IMAGE: {
        ASPECT_RATIO: '3:4',  // 竖版 A4 比例
        RESOLUTION: '2K',
        OUTPUT_FORMAT: 'png'
    }
};
