# -*- coding: utf-8 -*-
"""
手串雅集 - Flask 后端
功能：提供手串数据 API + 管理员认证 + 手串/样式 CRUD
运行：python server.py  （默认端口 5000）
"""

import json
import os
import uuid
from flask import Flask, request, jsonify, session, send_from_directory

app = Flask(__name__, static_folder='.', static_url_path='')
app.secret_key = 'shouchuan-yaji-secret-2026'

DATA_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data.json')
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')

# 管理员账号（可自行修改）
ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD = 'admin123'


# ==================== 数据读写 ====================

def load_data():
    """读取 data.json"""
    with open(DATA_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)


def save_data(data):
    """写入 data.json"""
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def is_logged_in():
    """检查是否已登录"""
    return session.get('logged_in') is True


# ==================== 公开 API（浏览无需登录） ====================

@app.route('/api/bracelets')
def api_get_bracelets():
    """获取所有手串数据"""
    return jsonify(load_data())


@app.route('/api/bracelets/<bid>')
def api_get_bracelet(bid):
    """获取单个手串数据"""
    data = load_data()
    if bid in data:
        return jsonify(data[bid])
    return jsonify({'error': '手串不存在'}), 404


# ==================== 认证 API ====================

@app.route('/api/login', methods=['POST'])
def api_login():
    """管理员登录"""
    body = request.get_json() or {}
    username = body.get('username', '')
    password = body.get('password', '')
    if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
        session['logged_in'] = True
        return jsonify({'success': True})
    return jsonify({'success': False, 'message': '用户名或密码错误'}), 401


@app.route('/api/logout', methods=['POST'])
def api_logout():
    """登出"""
    session.pop('logged_in', None)
    return jsonify({'success': True})


@app.route('/api/check-auth')
def api_check_auth():
    """检查登录状态"""
    return jsonify({'logged_in': is_logged_in()})


# ==================== 图片上传 API（需要登录） ====================

@app.route('/api/admin/upload', methods=['POST'])
def api_upload_image():
    """上传图片到 uploads 文件夹"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    if 'file' not in request.files:
        return jsonify({'error': '未选择文件'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': '未选择文件'}), 400
    # 检查文件扩展名
    allowed_ext = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'}
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_ext:
        return jsonify({'error': '不支持的图片格式'}), 400
    # 生成唯一文件名
    filename = uuid.uuid4().hex[:16] + ext
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    file.save(os.path.join(UPLOAD_FOLDER, filename))
    return jsonify({'success': True, 'path': '/uploads/' + filename})


@app.route('/api/footer', methods=['GET'])
def api_get_footer():
    """获取页脚信息"""
    data = load_data()
    return jsonify(data.get('_footer', {}))


@app.route('/api/admin/footer', methods=['PUT'])
def api_update_footer():
    """修改页脚信息"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    body = request.get_json() or {}
    data['_footer'] = body
    save_data(data)
    return jsonify({'success': True})


# ==================== 管理 API（需要登录） ====================
# 分类 CRUD

@app.route('/api/admin/categories', methods=['POST'])
def api_add_category():
    """新增分类"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    body = request.get_json() or {}
    name = body.get('name', '').strip()
    if not name:
        return jsonify({'error': '分类名不能为空'}), 400
    cats = data.get('_categories', [])
    if name in cats:
        return jsonify({'error': '分类已存在'}), 400
    cats.append(name)
    data['_categories'] = cats
    save_data(data)
    return jsonify({'success': True})


@app.route('/api/admin/categories/<name>', methods=['DELETE'])
def api_delete_category(name):
    """删除分类"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    cats = data.get('_categories', [])
    if name not in cats:
        return jsonify({'error': '分类不存在'}), 404
    cats.remove(name)
    data['_categories'] = cats
    save_data(data)
    return jsonify({'success': True})


# 手串 CRUD

@app.route('/api/admin/bracelets', methods=['POST'])
def api_add_bracelet():
    """新增手串"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    body = request.get_json() or {}
    bid = body.get('id', '').strip()
    if not bid or bid in data:
        return jsonify({'error': 'ID 为空或已存在'}), 400
    bracelet = {k: v for k, v in body.items() if k != 'id'}
    data[bid] = bracelet
    save_data(data)
    return jsonify({'success': True})


@app.route('/api/admin/bracelets/<bid>', methods=['PUT'])
def api_update_bracelet(bid):
    """修改手串（完整替换）"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    if bid not in data:
        return jsonify({'error': '手串不存在'}), 404
    body = request.get_json() or {}
    data[bid] = body
    save_data(data)
    return jsonify({'success': True})


@app.route('/api/admin/bracelets/<bid>', methods=['DELETE'])
def api_delete_bracelet(bid):
    """删除手串"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    if bid in data:
        del data[bid]
        save_data(data)
        return jsonify({'success': True})
    return jsonify({'error': '手串不存在'}), 404


# 样式 CRUD

@app.route('/api/admin/bracelets/<bid>/styles', methods=['POST'])
def api_add_style(bid):
    """新增样式"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    if bid not in data:
        return jsonify({'error': '手串不存在'}), 404
    body = request.get_json() or {}
    if 'styles' not in data[bid]:
        data[bid]['styles'] = []
    data[bid]['styles'].append(body)
    save_data(data)
    return jsonify({'success': True})


@app.route('/api/admin/bracelets/<bid>/styles/<int:idx>', methods=['PUT'])
def api_update_style(bid, idx):
    """修改样式"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    if bid not in data:
        return jsonify({'error': '手串不存在'}), 404
    styles = data[bid].get('styles', [])
    if idx < 0 or idx >= len(styles):
        return jsonify({'error': '样式不存在'}), 404
    body = request.get_json() or {}
    styles[idx] = body
    save_data(data)
    return jsonify({'success': True})


@app.route('/api/admin/bracelets/<bid>/styles/<int:idx>', methods=['DELETE'])
def api_delete_style(bid, idx):
    """删除样式"""
    if not is_logged_in():
        return jsonify({'error': '未登录'}), 401
    data = load_data()
    if bid not in data:
        return jsonify({'error': '手串不存在'}), 404
    styles = data[bid].get('styles', [])
    if idx < 0 or idx >= len(styles):
        return jsonify({'error': '样式不存在'}), 404
    styles.pop(idx)
    save_data(data)
    return jsonify({'success': True})


# ==================== 静态文件服务 ====================

@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')


@app.route('/<path:path>')
def serve_static(path):
    """ serve 静态文件（js/css 等）"""
    full_path = os.path.join('.', path)
    if os.path.isfile(full_path):
        return send_from_directory('.', path)
    # 对于不存在的路径，返回 index.html（SPA 行为）
    return send_from_directory('.', 'index.html')


if __name__ == '__main__':
    print('=' * 50)
    print('  手串雅集后端服务已启动')
    print('  访问地址：http://localhost:5000')
    print('  管理员账号：admin / admin123')
    print('=' * 50)
    app.run(debug=True, port=5000)
