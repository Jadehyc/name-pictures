/**
 * 主应用逻辑
 * 处理用户交互和整体流程控制
 */

// DOM 元素引用
const generateBtn = document.getElementById('generateBtn');
const regenerateBtn = document.getElementById('regenerateBtn');
const themeInput = document.getElementById('theme');
const titleInput = document.getElementById('title');
const statusSection = document.getElementById('statusSection');
const statusMessage = document.getElementById('statusMessage');
const resultSection = document.getElementById('resultSection');
const resultImage = document.getElementById('resultImage');
const downloadLink = document.getElementById('downloadLink');
const imageContainer = document.getElementById('imageContainer');
const imageInfo = document.getElementById('imageInfo');
const imageDimensions = document.getElementById('imageDimensions');
const imageSize = document.getElementById('imageSize');
const previewBtn = document.getElementById('previewBtn');
const previewModal = document.getElementById('previewModal');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const modalImage = document.getElementById('modalImage');
const modalZoomIn = document.getElementById('modalZoomIn');
const modalZoomOut = document.getElementById('modalZoomOut');
const modalReset = document.getElementById('modalReset');
const modalZoomLevel = document.getElementById('modalZoomLevel');

// 当前状态
let currentTheme = '';
let currentTitle = '';
let currentImageUrl = '';
let modalZoom = 1;

/**
 * 主生成流程
 */
async function handleGenerate() {
    const theme = themeInput.value.trim();
    const title = titleInput.value.trim();

    // 验证输入
    if (!theme) {
        showInputError(themeInput, '请输入主题/场景');
        return;
    }
    if (!title) {
        showInputError(titleInput, '请输入大标题');
        return;
    }

    // 保存当前输入
    currentTheme = theme;
    currentTitle = title;

    // 清除之前的错误状态
    clearInputErrors();

    try {
        // 重置界面状态
        resetUI();
        setButtonLoading(true);

        // Step 1: 调用 DeepSeek API 生成提示词
        updateStatus('正在生成提示词...', 0);
        const prompt = await generatePrompt(theme, title);

        // Step 2: 调用 Nano Banana Pro API 创建生成任务
        updateStatus('正在创建生成任务...', 1);
        const taskId = await createGenerationTask(prompt);

        // Step 3: 轮询等待生成完成
        updateStatus('正在生成图片，请稍候...', 2);
        const imageUrl = await waitForCompletion(taskId, (progress) => {
            updateProgress(progress);
        });

        // Step 4: 显示生成的图片
        showResult(imageUrl);

    } catch (error) {
        showError(error.message);
        console.error('生成失败:', error);
    } finally {
        setButtonLoading(false);
    }
}

/**
 * 重置界面状态
 */
function resetUI() {
    statusSection.style.display = 'block';
    statusSection.classList.remove('error');
    resultSection.style.display = 'none';
    updateProgress(0);
}

/**
 * 显示结果
 */
function showResult(imageUrl) {
    statusSection.style.display = 'none';
    resultSection.style.display = 'block';
    currentImageUrl = imageUrl;

    // 显示加载占位符
    const placeholder = imageContainer.querySelector('.image-placeholder');
    if (placeholder) {
        placeholder.style.display = 'flex';
    }
    resultImage.style.display = 'none';
    imageInfo.style.display = 'none';

    // 预加载图片
    const tempImg = new Image();
    tempImg.crossOrigin = 'anonymous';

    tempImg.onload = () => {
        console.log('图片加载成功');

        // 隐藏占位符，显示图片
        if (placeholder) {
            placeholder.style.display = 'none';
        }
        resultImage.style.display = 'block';
        resultImage.src = imageUrl;

        // 显示图片信息
        imageInfo.style.display = 'flex';
        imageDimensions.textContent = `尺寸: ${tempImg.naturalWidth} × ${tempImg.naturalHeight}`;

        // 获取文件大小（估算）
        const estimatedSize = Math.round((tempImg.naturalWidth * tempImg.naturalHeight * 4) / 1024);
        imageSize.textContent = `大小: ~${estimatedSize} KB`;
    };

    tempImg.onerror = () => {
        console.error('图片加载失败');
        if (placeholder) {
            placeholder.innerHTML = '<p style="color: var(--primary-color);">图片加载失败</p>';
        }
    };

    tempImg.src = imageUrl;

    // 更新下载链接
    const filename = `${currentTitle}_${currentTheme}.png`;
    downloadLink.href = imageUrl;
    downloadLink.download = filename;
}

/**
 * 打开全屏预览
 */
function openPreview() {
    if (!currentImageUrl) return;

    modalImage.src = currentImageUrl;
    modalZoom = 1;
    updateModalZoom();
    previewModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

/**
 * 关闭全屏预览
 */
function closePreview() {
    previewModal.style.display = 'none';
    document.body.style.overflow = '';
    modalZoom = 1;
}

/**
 * 更新模态框缩放
 */
function updateModalZoom() {
    modalImage.style.transform = `scale(${modalZoom})`;
    modalZoomLevel.textContent = `${Math.round(modalZoom * 100)}%`;
}

/**
 * 放大图片
 */
function zoomIn() {
    modalZoom = Math.min(modalZoom + 0.25, 5);
    updateModalZoom();
}

/**
 * 缩小图片
 */
function zoomOut() {
    modalZoom = Math.max(modalZoom - 0.25, 0.25);
    updateModalZoom();
}

/**
 * 重置缩放
 */
function resetZoom() {
    modalZoom = 1;
    updateModalZoom();
}

/**
 * 显示错误信息
 */
function showError(message) {
    statusSection.classList.add('error');
    statusMessage.textContent = message;
}

/**
 * 更新状态消息
 * @param {string} message - 状态消息
 * @param {number} step - 当前步骤（0-2）
 */
function updateStatus(message, step) {
    const steps = ['生成提示词', '创建任务', '生成图片'];
    statusMessage.textContent = `步骤 ${step + 1}/3: ${message}`;
}

/**
 * 更新进度条
 * @param {number} percent - 进度百分比 (0-100)
 */
function updateProgress(percent) {
    document.getElementById('progressBar').style.width = `${Math.min(percent, 100)}%`;
}

/**
 * 设置按钮加载状态
 * @param {boolean} loading - 是否加载中
 */
function setButtonLoading(loading) {
    generateBtn.disabled = loading;
    const btnText = generateBtn.querySelector('.btn-text');
    const btnLoading = generateBtn.querySelector('.btn-loading');

    if (loading) {
        btnText.style.display = 'none';
        btnLoading.style.display = 'inline-flex';
    } else {
        btnText.style.display = 'inline';
        btnLoading.style.display = 'none';
    }
}

/**
 * 显示输入错误
 * @param {HTMLInputElement} input - 输入框元素
 * @param {string} message - 错误消息
 */
function showInputError(input, message) {
    input.style.borderColor = 'var(--primary-color)';
    input.focus();

    // 创建或更新错误提示
    let errorHint = input.parentElement.querySelector('.error-hint');
    if (!errorHint) {
        errorHint = document.createElement('span');
        errorHint.className = 'error-hint';
        errorHint.style.color = 'var(--primary-color)';
        errorHint.style.fontSize = '0.85rem';
        errorHint.style.marginTop = '4px';
        errorHint.style.display = 'block';
        input.parentElement.appendChild(errorHint);
    }
    errorHint.textContent = message;

    // 输入时清除错误
    const clearHandler = () => {
        clearInputErrors();
        input.removeEventListener('input', clearHandler);
    };
    input.addEventListener('input', clearHandler);
}

/**
 * 清除所有输入错误状态
 */
function clearInputErrors() {
    document.querySelectorAll('.error-hint').forEach(el => el.remove());
    [themeInput, titleInput].forEach(input => {
        input.style.borderColor = '';
    });
}

/**
 * 检查 API Key 配置
 */
function checkApiConfig() {
    const missingKeys = [];

    if (CONFIG.DEEPSEEK.API_KEY === 'YOUR_DEEPSEEK_API_KEY') {
        missingKeys.push('DeepSeek API Key');
    }

    if (CONFIG.NANO_BANANA.API_KEY === 'YOUR_NANO_BANANA_API_KEY') {
        missingKeys.push('Nano Banana Pro API Key');
    }

    if (missingKeys.length > 0) {
        console.warn('请在 js/config.js 中配置以下 API Key:', missingKeys.join(', '));
    }
}

// 页面加载时检查配置
checkApiConfig();

// 事件监听
generateBtn.addEventListener('click', handleGenerate);
regenerateBtn.addEventListener('click', handleGenerate);

// 预览按钮事件
previewBtn.addEventListener('click', openPreview);
resultImage.addEventListener('click', openPreview);

// 模态框事件
modalClose.addEventListener('click', closePreview);
modalOverlay.addEventListener('click', closePreview);
modalZoomIn.addEventListener('click', zoomIn);
modalZoomOut.addEventListener('click', zoomOut);
modalReset.addEventListener('click', resetZoom);

// ESC 键关闭模态框
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && previewModal.style.display !== 'none') {
        closePreview();
    }
});

// 鼠标滚轮缩放
modalImage.addEventListener('wheel', (e) => {
    if (previewModal.style.display !== 'none') {
        e.preventDefault();
        if (e.deltaY < 0) {
            zoomIn();
        } else {
            zoomOut();
        }
    }
});

// 支持回车键提交
titleInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleGenerate();
    }
});

themeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        titleInput.focus();
    }
});
