/**
 * Nano Banana Pro API 调用模块
 * 用于创建图片生成任务并获取结果
 */

/**
 * 创建图片生成任务
 * @param {string} prompt - 绘图提示词
 * @returns {Promise<string>} 任务 ID
 */
async function createGenerationTask(prompt) {
    console.log('[创建任务] 开始创建图片生成任务');
    console.log('[创建任务] 提示词长度:', prompt.length, '字符');

    const requestBody = {
        model: CONFIG.NANO_BANANA.MODEL,
        input: {
            prompt: prompt,
            aspect_ratio: CONFIG.IMAGE.ASPECT_RATIO,
            resolution: CONFIG.IMAGE.RESOLUTION,
            output_format: CONFIG.IMAGE.OUTPUT_FORMAT
        }
    };

    console.log('[创建任务] 请求参数:', {
        model: requestBody.model,
        aspect_ratio: requestBody.input.aspect_ratio,
        resolution: requestBody.input.resolution,
        output_format: requestBody.input.output_format
    });

    const response = await fetch(`${CONFIG.NANO_BANANA.BASE_URL}/createTask`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${CONFIG.NANO_BANANA.API_KEY}`
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[创建任务] 请求失败:', response.status, errorData);
        throw new Error(`创建任务失败: ${response.status} - ${errorData.msg || response.statusText}`);
    }

    const data = await response.json();
    console.log('[创建任务] 响应数据:', data);

    if (data.code !== 200) {
        console.error('[创建任务] API 返回错误:', data);
        throw new Error(`创建任务失败: ${data.msg || '未知错误'}`);
    }

    if (!data.data || !data.data.taskId) {
        console.error('[创建任务] 响应中缺少 taskId');
        throw new Error('创建任务失败: 未返回 taskId');
    }

    console.log('[创建任务] 任务创建成功, taskId:', data.data.taskId);
    return data.data.taskId;
}

/**
 * 查询任务状态
 * @param {string} taskId - 任务 ID
 * @returns {Promise<Object>} 任务状态信息
 */
async function getTaskStatus(taskId) {
    const url = `${CONFIG.NANO_BANANA.BASE_URL}/recordInfo?taskId=${taskId}`;
    const response = await fetch(
        url,
        {
            headers: {
                'Authorization': `Bearer ${CONFIG.NANO_BANANA.API_KEY}`
            }
        }
    );

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[查询状态] 请求失败:', response.status, errorData);
        throw new Error(`查询任务失败: ${response.status} - ${errorData.msg || response.statusText}`);
    }

    const data = await response.json();

    if (data.code !== 200) {
        console.error('[查询状态] API 返回错误:', data);
        throw new Error(`查询任务失败: ${data.msg || '未知错误'}`);
    }

    if (!data.data) {
        console.error('[查询状态] 响应中缺少任务数据');
        throw new Error('查询任务失败: 未返回任务数据');
    }

    return data.data;
}

/**
 * 轮询等待任务完成
 * @param {string} taskId - 任务 ID
 * @param {function} onProgress - 进度回调函数
 * @returns {Promise<string>} 生成的图片 URL
 */
async function waitForCompletion(taskId, onProgress) {
    let attempts = 0;
    const startTime = Date.now();
    console.log('[轮询] 开始等待任务完成, taskId:', taskId);

    while (attempts < CONFIG.POLLING.MAX_ATTEMPTS) {
        try {
            const task = await getTaskStatus(taskId);
            const elapsed = Math.round((Date.now() - startTime) / 1000);

            console.log(`[轮询] 第 ${attempts + 1} 次查询 (${elapsed}s), 状态: ${task.state}`);

            // 任务成功完成
            if (task.state === 'success') {
                console.log('[轮询] 任务成功完成');
                if (!task.resultJson) {
                    throw new Error('任务成功但未返回结果');
                }

                const result = JSON.parse(task.resultJson);

                if (!result.resultUrls || result.resultUrls.length === 0) {
                    throw new Error('任务成功但未返回图片 URL');
                }

                console.log('[轮询] 获取到图片 URL:', result.resultUrls[0]);
                return result.resultUrls[0];
            }

            // 任务失败
            if (task.state === 'fail') {
                console.error('[轮询] 任务失败:', task.failMsg);
                throw new Error(task.failMsg || '图片生成失败');
            }

            // 仍在等待中（waiting 或其他状态）
            attempts++;

            // 计算进度百分比（渐进式更新，最多到 95%）
            const progress = Math.min(50 + (attempts / CONFIG.POLLING.MAX_ATTEMPTS) * 45, 95);

            if (onProgress) {
                onProgress(progress);
            }

            // 等待下一次轮询
            await sleep(CONFIG.POLLING.INTERVAL);

        } catch (error) {
            // 如果是网络错误，继续重试
            if (error.message.includes('网络') || error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
                console.warn('[轮询] 网络错误，重试中...', error.message);
                attempts++;
                await sleep(CONFIG.POLLING.INTERVAL);
                continue;
            }
            console.error('[轮询] 发生错误:', error);
            throw error;
        }
    }

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    console.error(`[轮询] 任务超时（已等待 ${elapsed} 秒，超过最大尝试次数 ${CONFIG.POLLING.MAX_ATTEMPTS}）`);

    // 尝试最后一次查询
    try {
        const finalTask = await getTaskStatus(taskId);
        console.log('[轮询] 最后一次查询结果:', finalTask);
        if (finalTask.state === 'success') {
            const result = JSON.parse(finalTask.resultJson);
            if (result.resultUrls && result.resultUrls.length > 0) {
                return result.resultUrls[0];
            }
        }
    } catch (e) {
        console.error('[轮询] 最后一次查询也失败了:', e);
    }

    throw new Error(`任务超时（已等待 ${elapsed} 秒，请稍后重试或联系客服）`);
}

/**
 * 延迟函数
 * @param {number} ms - 延迟毫秒数
 * @returns {Promise<void>}
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
