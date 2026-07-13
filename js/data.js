/* ========== 数据加载与图片生成 ========== */

/* ============ 图片地址生成（可替换为本地图片路径） ============ */
function img(p) {
    return 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=' + encodeURIComponent(p) + '&image_size=landscape_4_3';
}

/* ============ 手串数据（从后端 API 加载） ============ */
var DATA = {};

/* ============ 分类列表（从后端 API 加载） ============ */
var CATEGORIES = [];

/* ============ 页脚信息（从后端 API 加载） ============ */
var FOOTER = {};

/* ============ 从后端获取手串数据 ============ */
async function fetchData() {
    try {
        var res = await fetch('/api/bracelets');
        var raw = await res.json();
        // 分离分类列表
        CATEGORIES = raw['_categories'] || [];
        delete raw['_categories'];
        // 分离页脚信息
        FOOTER = raw['_footer'] || {};
        delete raw['_footer'];
        DATA = raw;
        // 渲染页脚
        renderFooter();
    } catch (e) {
        console.error('数据加载失败:', e);
    }
}

/* ============ 渲染页脚 ============ */
function renderFooter() {
    var f = FOOTER;
    var el;
    el = document.getElementById('footer-heading'); if (el) el.textContent = f.heading || '';
    el = document.getElementById('footer-sub'); if (el) el.textContent = f.sub || '';
    el = document.getElementById('footer-address'); if (el) el.innerHTML = f.address || '';
    el = document.getElementById('footer-contact'); if (el) el.innerHTML = f.contact || '';
    el = document.getElementById('footer-wechat'); if (el) el.innerHTML = f.wechat || '';
    el = document.getElementById('footer-copyright'); if (el) el.textContent = f.copyright || '';
}

/* ============ 刷新数据（管理操作后调用） ============ */
async function refreshData() {
    await fetchData();
}

/* ============ 根据图片 base 生成四张轮播图 ============ */
function buildImages(base) {
    return [
        img(base + ', overall, product photography, oriental style'),
        img(base + ', macro texture close up, natural surface'),
        img(base + ' worn on wrist, hand close up'),
        img(base + ' string, traditional Chinese mala, warm lighting')
    ];
}

/* ============ 获取手串轮播图（优先本地图片） ============ */
function getImages(b) {
    if (b && b.images && b.images.length) {
        return b.images;
    }
    return buildImages(b ? b.base : '');
}

/* ============ 获取手串缩略图（优先本地图片） ============ */
function getThumb(b) {
    if (b && b.thumb) {
        return b.thumb;
    }
    var imgPrompt = b ? (b.base || b.name) : '';
    return 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=' +
        encodeURIComponent(imgPrompt + ' beaded bracelet, product photo, oriental style') +
        '&image_size=square';
}

/* ============ 获取样式图片（优先本地图片） ============ */
function getStyleImage(s) {
    if (s && s.img) {
        return s.img;
    }
    var prompt = s ? (s.imgPrompt || s.name || '') : '';
    return 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=' +
        encodeURIComponent(prompt) + '&image_size=landscape_4_3';
}
