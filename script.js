document.addEventListener('DOMContentLoaded', function() {
    // 初始化日期为今天
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('publish_date').value = today;
    
    // 切换输入方式
    const toggleInput = () => {
        const inputMethod = document.querySelector('input[name="input_method"]:checked').value;
        const manualInput = document.getElementById("manual-input");
        const autoInput = document.getElementById("auto-input");
        
        if (inputMethod === "auto") {
            manualInput.style.display = "none";
            autoInput.style.display = "block";
        } else {
            manualInput.style.display = "block";
            autoInput.style.display = "none";
        }
    };
    
    // 添加事件监听器
    document.getElementById('manual').addEventListener('change', toggleInput);
    document.getElementById('auto').addEventListener('change', toggleInput);
    
    // 自动获取文章信息
    document.getElementById('fetch-info').addEventListener('click', async function() {
        const url = document.getElementById('url').value.trim();
        if (!url) {
            showError("请输入公众号文章链接");
            return;
        }
        
        showLoading(true);
        
        try {
            // 使用代理服务绕过CORS限制
            const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
            const response = await fetch(proxyUrl);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(`获取文章失败: ${data.error}`);
            }
            
            // 解析HTML内容
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            
            // 提取文章信息
            const articleInfo = extractArticleInfo(doc);
            
            // 填充到手动输入框
            document.getElementById('author').value = articleInfo.author;
            document.getElementById('title').value = articleInfo.title;
            document.getElementById('publish_date').value = articleInfo.publish_date;
            document.getElementById('manual_url').value = articleInfo.url;
            
            // 切换到手动输入模式
            document.getElementById('manual').checked = true;
            toggleInput();
            
            showSuccess("文章信息获取成功！");
        } catch (error) {
            showError(`获取文章信息失败: ${error.message}`);
        } finally {
            showLoading(false);
        }
    });
    
    // 生成引文
    document.getElementById('generate-btn').addEventListener('click', function() {
        const inputMethod = document.querySelector('input[name="input_method"]:checked').value;
        const citationStyle = document.getElementById('citation_style').value;
        
        showLoading(true);
        
        try {
            let articleInfo;
            
            if (inputMethod === "manual") {
                // 手动输入模式
                const author = document.getElementById('author').value.trim();
                const title = document.getElementById('title').value.trim();
                const publish_date = document.getElementById('publish_date').value;
                const url = document.getElementById('manual_url').value.trim();
                
                if (!author || !title || !publish_date || !url) {
                    throw new Error("请填写所有必填字段");
                }
                
                articleInfo = { author, title, publish_date, url };
            } else {
                // 自动获取模式
                const url = document.getElementById('url').value.trim();
                if (!url) {
                    throw new Error("请输入公众号文章链接");
                }
                
                // 直接从页面提取信息
                articleInfo = extractArticleInfo(document);
                articleInfo.url = url;
            }
            
            // 生成引文
            const citation = formatCitation(articleInfo, citationStyle);
            
            // 显示结果
            showCitationResult(citation);
        } catch (error) {
            showError(error.message);
        } finally {
            showLoading(false);
        }
    });
    
    // 复制到剪贴板
    document.getElementById('copy-btn').addEventListener('click', function() {
        const citationOutput = document.getElementById('citation-output');
        citationOutput.select();
        
        try {
            const successful = document.execCommand('copy');
            if (successful) {
                showSuccess("引文已复制到剪贴板！");
            } else {
                throw new Error("复制失败");
            }
        } catch (error) {
            showError("复制失败，请手动选择文本复制。");
        }
    });
    
    // 显示加载状态
    function showLoading(show) {
        const loading = document.getElementById('loading');
        loading.style.display = show ? 'block' : 'none';
    }
    
    // 显示错误信息
    function showError(message) {
        const error = document.getElementById('error');
        const errorMessage = document.getElementById('error-message');
        
        errorMessage.textContent = message;
        error.style.display = 'block';
        document.getElementById('result-section').style.display = 'none';
        
        // 滚动到错误区域
        error.scrollIntoView({ behavior: 'smooth' });
    }
    
    // 显示成功信息
    function showSuccess(message) {
        // 创建临时成功消息
        const successAlert = document.createElement('div');
        successAlert.className = 'alert alert-success alert-dismissible fade show';
        successAlert.innerHTML = `
            <i class="fas fa-check-circle"></i> ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        const content = document.querySelector('.content');
        content.insertBefore(successAlert, document.querySelector('.input-section'));
        
        // 3秒后自动消失
        setTimeout(() => {
            successAlert.remove();
        }, 3000);
    }
    
    // 显示引文结果
    function showCitationResult(citation) {
        document.getElementById('citation-output').value = citation;
        const resultSection = document.getElementById('result-section');
        resultSection.style.display = 'block';
        document.getElementById('error').style.display = 'none';
        
        // 滚动到结果区域
        resultSection.scrollIntoView({ behavior: 'smooth' });
    }
    
    // 提取文章信息
    function extractArticleInfo(doc) {
        // 提取标题
        const titleElement = doc.querySelector('meta[property="og:title"]') || 
                             doc.querySelector('title') || 
                             doc.querySelector('.rich_media_title');
        const title = titleElement ? 
                     (titleElement.getAttribute('content') || titleElement.textContent) : 
                     '未知标题';
        
        // 提取作者
        const authorElement = doc.querySelector('meta[name="author"]') || 
                             doc.querySelector('.rich_media_meta.rich_media_meta_text') || 
                             doc.querySelector('.profile_nickname') || 
                             doc.querySelector('#js_name');
        const author = authorElement ? 
                      (authorElement.getAttribute('content') || authorElement.textContent) : 
                      '未知作者';
        
        // 提取发布日期
        const dateElement = doc.querySelector('meta[property="article:published_time"]') || 
                           doc.querySelector('#publish_time') || 
                           doc.querySelector('.rich_media_meta.rich_media_meta_text');
        let publishDate = '未知日期';
        
        if (dateElement) {
            const dateContent = dateElement.getAttribute('content') || dateElement.textContent;
            // 尝试解析日期
            try {
                const date = new Date(dateContent);
                if (!isNaN(date)) {
                    publishDate = date.toISOString().split('T')[0];
                } else if (dateContent.match(/\d{4}-\d{2}-\d{2}/)) {
                    publishDate = dateContent.match(/\d{4}-\d{2}-\d{2}/)[0];
                }
            } catch (e) {
                console.error('日期解析失败', e);
            }
        }
        
        return {
            author: author.trim(),
            title: title.trim().replace(' - 微信公众平台', '').replace(' - 微信公众号', ''),
            publish_date: publishDate,
            url: document.getElementById('url')?.value || ''
        };
    }
    
    // 格式化引文
    function formatCitation(info, style) {
        const accessDate = new Date().toISOString().split('T')[0];
        
        switch (style) {
            case "APA":
                return `${info.author}. (${info.publish_date.substring(0,4)}). ${info.title}. [微信公众号文章]. 检索于 ${accessDate}, 取自 ${info.url}`;
            case "MLA":
                return `${info.author}. "${info.title}." [微信公众号文章], ${info.publish_date}, ${info.url}.`;
            case "Chicago":
                return `${info.author}. "${info.title}." [微信公众号文章]. ${info.publish_date}. Accessed ${accessDate}. ${info.url}.`;
            case "GB/T 7714-2015":
                return `${info.author}. ${info.title}[EB/OL]. [微信公众号]. ${info.publish_date} [${accessDate}]. ${info.url}`;
            default:
                return "不支持的引文格式";
        }
    }
});