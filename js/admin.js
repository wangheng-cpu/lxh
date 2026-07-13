/* ========== 管理员模块：登录认证 + 内联增删改 ==========
 * 设计：管理员登录后，在游客浏览的各视图（种类/详情/样式）内联显示管理按钮
 *       编辑/新增操作通过模态框完成，不跳转视图
 * 依赖：全局 DATA、App、Filter、StylesView、refreshData
 * 后端：Flask 提供 /api/check-auth、/api/login、/api/logout 及 /api/admin/* 接口
 * ============================================================ */
var Admin = {
    loggedIn: false,
    editingBid: null,       // 当前编辑的手串 ID（null 表示新增）
    editingStyleIdx: null,  // 当前编辑的样式索引（-1 表示新增）

    /* ============ 初始化 ============ */
    init: function () {
        var self = this;
        // 检查登录状态（异步，不阻塞）
        this.checkAuth();

        // 导航栏「管理员」链接：已登录登出提示，未登录弹登录框
        var navAdmin = document.getElementById('nav-admin');
        if (navAdmin) {
            navAdmin.addEventListener('click', function () {
                if (self.loggedIn) {
                    if (confirm('已登录，是否退出登录？')) {
                        self.logout();
                    }
                } else {
                    self.showLoginModal();
                }
            });
        }

        // 登录弹窗按钮
        var loginSubmit = document.getElementById('login-submit');
        if (loginSubmit) {
            loginSubmit.addEventListener('click', function () {
                self.login();
            });
        }
        var loginCancel = document.getElementById('login-cancel');
        if (loginCancel) {
            loginCancel.addEventListener('click', function () {
                self.hideLoginModal();
            });
        }
        // 密码框回车登录
        var loginPass = document.getElementById('login-pass');
        if (loginPass) {
            loginPass.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.keyCode === 13) {
                    self.login();
                }
            });
        }

        // 动态创建样式编辑弹窗
        this._createStyleModal();
    },

    /* ============ 认证相关 ============ */
    checkAuth: async function () {
        try {
            var res = await fetch('/api/check-auth');
            var data = await res.json();
            this.loggedIn = data.logged_in ? true : false;
        } catch (e) {
            this.loggedIn = false;
        }
        this.updateNav();
        // 已登录则注入当前视图的管理控件
        if (this.loggedIn && App.currentViewId) {
            this.injectControls(App.currentViewId, App.currentType);
            this.injectFooterControls();
        }
    },

    updateNav: function () {
        var navAdmin = document.getElementById('nav-admin');
        if (!navAdmin) return;
        if (this.loggedIn) {
            navAdmin.textContent = '退出登录';
            navAdmin.classList.add('logged-in');
        } else {
            navAdmin.textContent = '管理员';
            navAdmin.classList.remove('logged-in');
        }
    },

    showLoginModal: function () {
        var modal = document.getElementById('login-modal');
        if (modal) modal.classList.add('show');
        var errorEl = document.getElementById('login-error');
        if (errorEl) errorEl.textContent = '';
        var userInput = document.getElementById('login-user');
        if (userInput) userInput.focus();
    },

    hideLoginModal: function () {
        var modal = document.getElementById('login-modal');
        if (modal) modal.classList.remove('show');
        var userInput = document.getElementById('login-user');
        var passInput = document.getElementById('login-pass');
        if (userInput) userInput.value = '';
        if (passInput) passInput.value = '';
    },

    login: async function () {
        var username = document.getElementById('login-user').value;
        var password = document.getElementById('login-pass').value;
        var errorEl = document.getElementById('login-error');
        if (errorEl) errorEl.textContent = '';
        try {
            var res = await fetch('/api/login', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({username: username, password: password})
            });
            var data = await res.json();
            if (data.success) {
                this.loggedIn = true;
                this.updateNav();
                this.hideLoginModal();
                // 注入管理控件到当前视图
                this.injectControls(App.currentViewId, App.currentType);
                // 注入页脚编辑按钮
                this.injectFooterControls();
            } else {
                if (errorEl) errorEl.textContent = data.message || '登录失败';
            }
        } catch (e) {
            if (errorEl) errorEl.textContent = '网络错误，请稍后重试';
        }
    },

    logout: async function () {
        try {
            await fetch('/api/logout', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'}
            });
        } catch (e) {
            // 忽略网络错误
        }
        this.loggedIn = false;
        this.updateNav();
        // 清除所有管理控件（包括页脚编辑按钮）
        this.clearControls();
        var footerBtn = document.querySelector('.footer-edit-btn');
        if (footerBtn) footerBtn.remove();
        // 关闭可能打开的弹窗
        this.hideBraceletModal();
        if (typeof this.hideStyleModal === 'function') this.hideStyleModal();
        // 刷新数据并回到首页
        await refreshData();
        App.showView('view-home');
    },

    /* ============ 管理控件注入 ============ */
    injectControls: function (viewId, type) {
        if (!this.loggedIn) return;
        this.clearControls();
        if (viewId === 'view-types') {
            this.injectTypesControls();
            this.injectCategoryControls();
        } else if (viewId === 'view-detail') {
            this.injectDetailControls(type);
        } else if (viewId === 'view-styles') {
            this.injectStylesControls(type);
        }
    },

    clearControls: function () {
        // 清空管理控件容器的 innerHTML
        var barIds = ['types-admin-bar', 'detail-admin-bar', 'styles-admin-bar'];
        for (var i = 0; i < barIds.length; i++) {
            var bar = document.getElementById(barIds[i]);
            if (bar) bar.innerHTML = '';
        }
        // 移除所有内联管理控件（跳过页脚编辑按钮）
        var els = document.querySelectorAll('.admin-inline');
        for (var i = 0; i < els.length; i++) {
            if (!els[i].classList.contains('footer-edit-btn')) {
                els[i].remove();
            }
        }
    },

    /* ============ 种类页：注入管理按钮 ============ */
    injectTypesControls: function () {
        // 顶部工具栏
        var bar = document.getElementById('types-admin-bar');
        if (bar) {
            bar.innerHTML = '<div class="admin-top-bar">' +
                '<span class="admin-mode-tag">管理模式</span>' +
                '<button class="btn btn-sm" onclick="Admin.showAddForm()">+ 添加手串</button>' +
                '</div>';
        }
        // 每张卡片底部添加编辑/删除按钮
        var cards = document.querySelectorAll('#types-grid .card');
        for (var i = 0; i < cards.length; i++) {
            var bid = cards[i].dataset.bid;
            if (!bid) continue;
            var body = cards[i].querySelector('.card-body');
            if (body) {
                var btns = document.createElement('div');
                btns.className = 'admin-inline card-admin-btns';
                btns.innerHTML = '<button class="btn btn-sm" onclick="Admin.showEditForm(\'' + bid + '\')">编辑</button>' +
                    '<button class="btn btn-sm btn-danger" onclick="Admin.deleteBracelet(\'' + bid + '\')">删除</button>';
                body.appendChild(btns);
            }
        }
    },

    /* ============ 种类页：注入分类管理按钮 ============ */
    injectCategoryControls: function () {
        var bar = document.getElementById('filter-bar');
        if (!bar) return;
        // 在每个分类标签旁添加删除按钮
        var spans = bar.querySelectorAll('span[data-filter]');
        for (var i = 0; i < spans.length; i++) {
            var cat = spans[i].dataset.filter;
            if (cat === '全部') continue;
            var delBtn = document.createElement('span');
            delBtn.className = 'admin-inline cat-del-btn';
            delBtn.innerHTML = '×';
            delBtn.title = '删除分类「' + cat + '」';
            delBtn.setAttribute('data-del-cat', cat);
            delBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                Admin.deleteCategory(this.getAttribute('data-del-cat'));
            });
            spans[i].appendChild(delBtn);
        }
        // 在末尾添加"新增分类"按钮
        var addBtn = document.createElement('span');
        addBtn.className = 'admin-inline cat-add-btn';
        addBtn.innerHTML = '+ 添加分类';
        addBtn.addEventListener('click', function () {
            Admin.showAddCategoryModal();
        });
        bar.appendChild(addBtn);
    },

    /* ============ 添加分类弹窗 ============ */
    showAddCategoryModal: function () {
        var name = prompt('请输入新分类名称：');
        if (!name || !name.trim()) return;
        this.addCategory(name.trim());
    },

    addCategory: async function (name) {
        try {
            var res = await fetch('/api/admin/categories', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({name: name})
            });
            var data = await res.json();
            if (data.success) {
                await refreshData();
                Filter.render();
            } else {
                alert(data.error || '添加失败');
            }
        } catch (e) {
            alert('网络错误：' + e.message);
        }
    },

    deleteCategory: async function (name) {
        if (!confirm('确定删除分类「' + name + '」吗？\n注意：该分类下的手串不会被删除，但会显示为"其他"分类。')) return;
        try {
            var res = await fetch('/api/admin/categories/' + encodeURIComponent(name), {
                method: 'DELETE',
                headers: {'Content-Type': 'application/json'}
            });
            var data = await res.json();
            if (data.success) {
                await refreshData();
                Filter.render();
            } else {
                alert(data.error || '删除失败');
            }
        } catch (e) {
            alert('网络错误：' + e.message);
        }
    },

    /* ============ 页脚：注入编辑按钮 ============ */
    injectFooterControls: function () {
        var footerTop = document.querySelector('.footer-top');
        if (!footerTop) return;
        // 避免重复注入
        if (footerTop.querySelector('.footer-edit-btn')) return;
        var btn = document.createElement('button');
        btn.className = 'admin-inline btn btn-sm footer-edit-btn';
        btn.textContent = '编辑页脚信息';
        btn.addEventListener('click', function () {
            Admin.showFooterForm();
        });
        footerTop.appendChild(btn);
    },

    /* ============ 页脚编辑弹窗 ============ */
    showFooterForm: function () {
        var f = FOOTER || {};
        var html = '';
        html += '<div class="form-group"><label>标题</label><input type="text" id="ft-heading" value="' + this._esc(f.heading) + '"></div>';
        html += '<div class="form-group"><label>副标题</label><input type="text" id="ft-sub" value="' + this._esc(f.sub) + '"></div>';
        html += '<div class="form-group"><label>门店地址（可用 &lt;br&gt; 换行）</label><textarea id="ft-address">' + this._esc(f.address) + '</textarea></div>';
        html += '<div class="form-group"><label>联系方式（可用 &lt;br&gt; 换行）</label><textarea id="ft-contact">' + this._esc(f.contact) + '</textarea></div>';
        html += '<div class="form-group"><label>微信 / 营业（可用 &lt;br&gt; 换行）</label><textarea id="ft-wechat">' + this._esc(f.wechat) + '</textarea></div>';
        html += '<div class="form-group"><label>版权信息</label><input type="text" id="ft-copyright" value="' + this._esc(f.copyright) + '"></div>';
        html += '<div class="form-actions">';
        html += '<button class="btn" onclick="Admin.saveFooter()">保存</button>';
        html += '<button class="btn btn-outline" onclick="Admin.hideBraceletModal()">取消</button>';
        html += '</div>';

        var titleEl = document.getElementById('bracelet-modal-title');
        if (titleEl) titleEl.textContent = '编辑页脚信息';
        var form = document.getElementById('bracelet-form');
        form.innerHTML = html;
        document.getElementById('bracelet-modal').classList.add('show');
    },

    saveFooter: async function () {
        var footer = {
            heading: document.getElementById('ft-heading').value,
            sub: document.getElementById('ft-sub').value,
            address: document.getElementById('ft-address').value,
            contact: document.getElementById('ft-contact').value,
            wechat: document.getElementById('ft-wechat').value,
            copyright: document.getElementById('ft-copyright').value
        };
        try {
            var res = await fetch('/api/admin/footer', {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(footer)
            });
            var data = await res.json();
            if (data.success) {
                await refreshData();
                this.hideBraceletModal();
            } else {
                alert(data.error || '保存失败');
            }
        } catch (e) {
            alert('网络错误：' + e.message);
        }
    },

    /* ============ 详情页：注入管理按钮 ============ */
    injectDetailControls: function (type) {
        var bid = type || App.currentType;
        var bar = document.getElementById('detail-admin-bar');
        if (bar) {
            bar.innerHTML = '<div class="admin-top-bar">' +
                '<span class="admin-mode-tag">管理模式</span>' +
                '<button class="btn btn-sm" onclick="Admin.showEditForm(\'' + bid + '\')">编辑此手串</button>' +
                '</div>';
        }
    },

    /* ============ 样式页：注入管理按钮 ============ */
    injectStylesControls: function (type) {
        var bid = type || App.currentType;
        // 顶部工具栏
        var bar = document.getElementById('styles-admin-bar');
        if (bar) {
            bar.innerHTML = '<div class="admin-top-bar">' +
                '<span class="admin-mode-tag">管理模式</span>' +
                '<button class="btn btn-sm" onclick="Admin._setCurrentBid(\'' + bid + '\');Admin.showStyleForm(-1)">+ 添加样式</button>' +
                '</div>';
        }
        // 每张样式卡片添加编辑/删除按钮
        var cards = document.querySelectorAll('#styles-grid .style-card');
        for (var i = 0; i < cards.length; i++) {
            var body = cards[i].querySelector('.card-body');
            if (body) {
                var btns = document.createElement('div');
                btns.className = 'admin-inline card-admin-btns';
                btns.innerHTML = '<button class="btn btn-sm" onclick="Admin._setCurrentBid(\'' + bid + '\');Admin.showStyleForm(' + i + ')">编辑</button>' +
                    '<button class="btn btn-sm btn-danger" onclick="Admin.deleteStyle(\'' + bid + '\', ' + i + ')">删除</button>';
                body.appendChild(btns);
            }
        }
    },

    /* ============ 设置当前编辑的手串 ID（供样式编辑使用） ============ */
    _setCurrentBid: function (bid) {
        this.editingBid = bid;
    },

    /* ============ 手串编辑/新增（模态框） ============ */
    showEditForm: function (bid) {
        this.editingBid = bid;
        var b = DATA[bid];
        if (!b) return;
        var titleEl = document.getElementById('bracelet-modal-title');
        if (titleEl) titleEl.textContent = '编辑手串 - ' + b.name;
        this._renderBraceletForm(bid, b, true);
        document.getElementById('bracelet-modal').classList.add('show');
    },

    showAddForm: function () {
        this.editingBid = null;
        var titleEl = document.getElementById('bracelet-modal-title');
        if (titleEl) titleEl.textContent = '新增手串';
        this._renderBraceletForm(null, {}, false);
        document.getElementById('bracelet-modal').classList.add('show');
    },

    _renderBraceletForm: function (bid, b, isEdit) {
        var form = document.getElementById('bracelet-form');
        var html = '';

        // ID
        if (isEdit) {
            html += '<div class="form-group"><label>ID</label><input type="text" id="edit-id" value="' + this._esc(bid) + '" readonly></div>';
        } else {
            html += '<div class="form-group"><label>ID</label><input type="text" id="edit-id" value="" placeholder="请输入手串 ID（如 xingyue）"></div>';
        }
        // 名称、分类
        var catOptions = '';
        for (var ci = 0; ci < CATEGORIES.length; ci++) {
            var cat = CATEGORIES[ci];
            catOptions += '<option value="' + this._esc(cat) + '"' + (b.category === cat ? ' selected' : '') + '>' + this._esc(cat) + '</option>';
        }
        // 如果当前分类不在列表中，添加一个额外选项
        if (b.category && CATEGORIES.indexOf(b.category) < 0) {
            catOptions += '<option value="' + this._esc(b.category) + '" selected>' + this._esc(b.category) + '</option>';
        }
        html += '<div class="form-row">';
        html += '<div class="form-group"><label>名称</label><input type="text" id="edit-name" value="' + this._esc(b.name) + '"></div>';
        html += '<div class="form-group"><label>分类</label><select id="edit-category">' + catOptions + '</select></div>';
        html += '</div>';
        // 英文名
        html += '<div class="form-group"><label>英文名</label><input type="text" id="edit-enName" value="' + this._esc(b.enName) + '"></div>';
        // 价格、原价
        html += '<div class="form-row">';
        html += '<div class="form-group"><label>价格</label><input type="text" id="edit-price" value="' + this._esc(b.price) + '"></div>';
        html += '<div class="form-group"><label>原价</label><input type="text" id="edit-oldPrice" value="' + this._esc(b.oldPrice) + '"></div>';
        html += '</div>';
        // 简短描述
        html += '<div class="form-group"><label>简短描述（种类列表展示）</label><input type="text" id="edit-shortDesc" value="' + this._esc(b.shortDesc) + '"></div>';
        // 详细描述
        html += '<div class="form-group"><label>详细描述</label><textarea id="edit-desc">' + this._esc(b.desc) + '</textarea></div>';
        // 图片关键词 base
        html += '<div class="form-group"><label>图片关键词 (base)</label><input type="text" id="edit-base" value="' + this._esc(b.base) + '"></div>';
        // 规格表
        html += '<div class="form-group"><label>规格表（每行 key|value）</label><textarea id="edit-specs">' + this._esc(this._specsToText(b.specs)) + '</textarea></div>';
        // 珠材溯源
        html += '<div class="form-group"><label>珠材溯源（HTML 内容）</label><textarea id="edit-origin">' + this._esc(b.origin) + '</textarea></div>';
        // 图片上传
        var thumbSrc = b.thumb || getThumb(b);
        html += '<div class="form-group"><label>列表缩略图</label>';
        html += '<div class="img-upload-area">';
        html += '<img id="edit-thumb-preview" src="' + this._esc(thumbSrc) + '" class="img-preview">';
        html += '<input type="file" id="edit-thumb-file" accept="image/*" onchange="Admin.uploadImage(\'thumb\')">';
        html += '<input type="hidden" id="edit-thumb-path" value="' + this._esc(b.thumb || '') + '">';
        html += '<p class="form-hint">点击上方选择图片上传，不上传则使用关键词生成</p>';
        html += '</div></div>';
        // 轮播图
        var imgs = getImages(b);
        html += '<div class="form-group"><label>详情轮播图（共 4 张）</label>';
        for (var ii = 0; ii < 4; ii++) {
            var imgSrc = (b.images && b.images[ii]) ? b.images[ii] : imgs[ii];
            html += '<div class="img-upload-area img-upload-inline">';
            html += '<img id="edit-img-preview-' + ii + '" src="' + this._esc(imgSrc) + '" class="img-preview">';
            html += '<input type="file" id="edit-img-file-' + ii + '" accept="image/*" onchange="Admin.uploadImage(\'img\', ' + ii + ')">';
            html += '<input type="hidden" id="edit-img-path-' + ii + '" value="' + this._esc((b.images && b.images[ii]) ? b.images[ii] : '') + '">';
            html += '</div>';
        }
        html += '</div>';
        // 样式提示（编辑时显示样式数量）
        if (isEdit) {
            var styleCount = (b.styles && b.styles.length) ? b.styles.length : 0;
            html += '<div class="form-group"><label>样式管理</label><p class="form-hint">当前共 ' + styleCount + ' 款样式，请在「同种珠子其他样式」页面进行样式的增删改。</p></div>';
        } else {
            html += '<div class="form-group"><label>样式管理</label><p class="form-hint">保存后，可在「同种珠子其他样式」页面添加样式。</p></div>';
        }
        // 底部按钮
        html += '<div class="form-actions">';
        html += '<button class="btn" onclick="Admin.saveBracelet()">保存手串</button>';
        html += '<button class="btn btn-outline" onclick="Admin.hideBraceletModal()">取消</button>';
        html += '</div>';

        form.innerHTML = html;
    },

    hideBraceletModal: function () {
        var modal = document.getElementById('bracelet-modal');
        if (modal) modal.classList.remove('show');
    },

    /* ============ 上传图片 ============ */
    uploadImage: async function (type, idx) {
        var fileInputId, previewId, pathId;
        if (type === 'thumb') {
            fileInputId = 'edit-thumb-file';
            previewId = 'edit-thumb-preview';
            pathId = 'edit-thumb-path';
        } else if (type === 'img') {
            fileInputId = 'edit-img-file-' + idx;
            previewId = 'edit-img-preview-' + idx;
            pathId = 'edit-img-path-' + idx;
        } else if (type === 'style') {
            fileInputId = 'style-img-file';
            previewId = 'style-img-preview';
            pathId = 'style-img-path';
        }
        var fileInput = document.getElementById(fileInputId);
        if (!fileInput || !fileInput.files[0]) return;
        var formData = new FormData();
        formData.append('file', fileInput.files[0]);
        try {
            var res = await fetch('/api/admin/upload', {
                method: 'POST',
                body: formData
            });
            var data = await res.json();
            if (data.success) {
                var previewEl = document.getElementById(previewId);
                previewEl.src = data.path;
                if (type === 'style') previewEl.style.display = 'block';
                document.getElementById(pathId).value = data.path;
            } else {
                alert(data.error || '上传失败');
            }
        } catch (e) {
            alert('上传错误：' + e.message);
        }
    },

    saveBracelet: async function () {
        var id = document.getElementById('edit-id').value.trim();
        var name = document.getElementById('edit-name').value;
        var category = document.getElementById('edit-category').value;
        var enName = document.getElementById('edit-enName').value;
        var price = document.getElementById('edit-price').value;
        var oldPrice = document.getElementById('edit-oldPrice').value;
        var shortDesc = document.getElementById('edit-shortDesc').value;
        var desc = document.getElementById('edit-desc').value;
        var base = document.getElementById('edit-base').value;
        var specsText = document.getElementById('edit-specs').value;
        var origin = document.getElementById('edit-origin').value;

        var specs = this._parseSpecs(specsText);

        // 收集图片路径
        var thumbPath = document.getElementById('edit-thumb-path').value;
        var images = [];
        for (var ii = 0; ii < 4; ii++) {
            var imgPath = document.getElementById('edit-img-path-' + ii).value;
            images.push(imgPath);
        }
        // 如果所有轮播图路径都为空，则不保存 images 字段（使用关键词生成）
        var hasImages = false;
        for (var hi = 0; hi < images.length; hi++) {
            if (images[hi]) { hasImages = true; break; }
        }

        // 构造手串对象
        var bracelet = {
            name: name,
            category: category,
            enName: enName,
            price: price,
            oldPrice: oldPrice,
            shortDesc: shortDesc,
            desc: desc,
            base: base,
            specs: specs,
            origin: origin,
            styles: []
        };
        if (thumbPath) bracelet.thumb = thumbPath;
        if (hasImages) bracelet.images = images;

        try {
            var res, data;
            if (this.editingBid === null) {
                // 新增
                if (!id) {
                    alert('请输入手串 ID');
                    return;
                }
                bracelet.id = id;
                res = await fetch('/api/admin/bracelets', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(bracelet)
                });
            } else {
                // 修改：保留原有样式
                var existing = DATA[this.editingBid];
                bracelet.styles = (existing && existing.styles) ? existing.styles : [];
                res = await fetch('/api/admin/bracelets/' + encodeURIComponent(this.editingBid), {
                    method: 'PUT',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(bracelet)
                });
            }
            data = await res.json();
            if (data.success) {
                await refreshData();
                this.hideBraceletModal();
                this._refreshCurrentView();
            } else {
                alert(data.error || '保存失败');
            }
        } catch (e) {
            alert('网络错误：' + e.message);
        }
    },

    deleteBracelet: async function (bid) {
        var b = DATA[bid];
        var name = b ? b.name : bid;
        if (!confirm('确定删除手串「' + name + '」吗？此操作不可撤销。')) return;
        try {
            var res = await fetch('/api/admin/bracelets/' + encodeURIComponent(bid), {
                method: 'DELETE',
                headers: {'Content-Type': 'application/json'}
            });
            var data = await res.json();
            if (data.success) {
                await refreshData();
                this._refreshCurrentView();
            } else {
                alert(data.error || '删除失败');
            }
        } catch (e) {
            alert('网络错误：' + e.message);
        }
    },

    /* ============ 样式编辑/新增 ============ */
    showStyleForm: function (idx) {
        this.editingStyleIdx = idx;
        var modal = document.getElementById('style-modal');
        if (!modal) return;
        var titleEl = document.getElementById('style-modal-title');

        if (idx >= 0) {
            // 编辑现有样式
            var b = DATA[this.editingBid];
            if (!b || !b.styles || !b.styles[idx]) return;
            var s = b.styles[idx];
            document.getElementById('style-name').value = s.name || '';
            document.getElementById('style-desc').value = s.desc || '';
            document.getElementById('style-spec').value = s.spec || '';
            document.getElementById('style-grade').value = s.grade || '';
            document.getElementById('style-price').value = s.price || '';
            document.getElementById('style-badge').value = s.badge || '';
            document.getElementById('style-badgeClass').value = s.badgeClass || '';
            document.getElementById('style-color').value = s.color || '';
            document.getElementById('style-crowd').value = s.crowd || '';
            document.getElementById('style-diff').value = s.diff || '';
            document.getElementById('style-imgPrompt').value = s.imgPrompt || '';
            // 设置样式图片预览
            var styleImgPath = s.img || '';
            var stylePreview = document.getElementById('style-img-preview');
            var stylePathInput = document.getElementById('style-img-path');
            if (stylePathInput) stylePathInput.value = styleImgPath;
            if (stylePreview) {
                if (styleImgPath) {
                    stylePreview.src = styleImgPath;
                    stylePreview.style.display = 'block';
                } else {
                    stylePreview.src = '';
                    stylePreview.style.display = 'none';
                }
            }
            if (titleEl) titleEl.textContent = '编辑样式';
        } else {
            // 新增样式：清空表单
            var fields = ['style-name','style-desc','style-spec','style-grade','style-price','style-badge','style-badgeClass','style-color','style-crowd','style-diff','style-imgPrompt','style-img-path'];
            for (var i = 0; i < fields.length; i++) {
                var el = document.getElementById(fields[i]);
                if (el) el.value = '';
            }
            // 清空图片预览
            var newPreview = document.getElementById('style-img-preview');
            if (newPreview) {
                newPreview.src = '';
                newPreview.style.display = 'none';
            }
            if (titleEl) titleEl.textContent = '新增样式';
        }

        modal.classList.add('show');
    },

    saveStyle: async function () {
        var style = {
            name: document.getElementById('style-name').value,
            desc: document.getElementById('style-desc').value,
            spec: document.getElementById('style-spec').value,
            grade: document.getElementById('style-grade').value,
            price: document.getElementById('style-price').value,
            badge: document.getElementById('style-badge').value,
            badgeClass: document.getElementById('style-badgeClass').value,
            color: document.getElementById('style-color').value,
            crowd: document.getElementById('style-crowd').value,
            diff: document.getElementById('style-diff').value,
            imgPrompt: document.getElementById('style-imgPrompt').value
        };
        // 收集样式图片路径
        var styleImgPath = document.getElementById('style-img-path').value;
        if (styleImgPath) style.img = styleImgPath;

        try {
            var res, data;
            if (this.editingStyleIdx === -1) {
                // 新增样式
                res = await fetch('/api/admin/bracelets/' + encodeURIComponent(this.editingBid) + '/styles', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(style)
                });
            } else {
                // 修改样式
                res = await fetch('/api/admin/bracelets/' + encodeURIComponent(this.editingBid) + '/styles/' + this.editingStyleIdx, {
                    method: 'PUT',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(style)
                });
            }
            data = await res.json();
            if (data.success) {
                await refreshData();
                this.hideStyleModal();
                this._refreshCurrentView();
            } else {
                alert(data.error || '保存失败');
            }
        } catch (e) {
            alert('网络错误：' + e.message);
        }
    },

    deleteStyle: async function (bid, idx) {
        if (!confirm('确定删除此样式吗？')) return;
        try {
            var res = await fetch('/api/admin/bracelets/' + encodeURIComponent(bid) + '/styles/' + idx, {
                method: 'DELETE',
                headers: {'Content-Type': 'application/json'}
            });
            var data = await res.json();
            if (data.success) {
                await refreshData();
                this._refreshCurrentView();
            } else {
                alert(data.error || '删除失败');
            }
        } catch (e) {
            alert('网络错误：' + e.message);
        }
    },

    /* ============ 刷新当前视图 ============ */
    _refreshCurrentView: function () {
        var viewId = App.currentViewId;
        var type = App.currentType;
        if (viewId === 'view-types') {
            Filter.render();
        } else if (viewId === 'view-detail') {
            Detail.render(type);
            this.injectDetailControls(type);
        } else if (viewId === 'view-styles') {
            StylesView.render(type);
            this.injectStylesControls(type);
        }
    },

    /* ============ 样式弹窗内部辅助 ============ */
    hideStyleModal: function () {
        var modal = document.getElementById('style-modal');
        if (modal) modal.classList.remove('show');
    },

    _createStyleModal: function () {
        var self = this;
        var html = '';
        html += '<div class="modal-overlay" id="style-modal">';
        html += '<div class="modal-box modal-large">';
        html += '<h3 class="modal-title" id="style-modal-title">编辑样式</h3>';
        // 名称
        html += '<div class="form-group"><label>名称</label><input type="text" id="style-name"></div>';
        // 描述
        html += '<div class="form-group"><label>描述</label><textarea id="style-desc"></textarea></div>';
        // 规格、等级
        html += '<div class="form-row">';
        html += '<div class="form-group"><label>规格</label><input type="text" id="style-spec"></div>';
        html += '<div class="form-group"><label>等级</label><input type="text" id="style-grade"></div>';
        html += '</div>';
        // 价格、徽章文字
        html += '<div class="form-row">';
        html += '<div class="form-group"><label>价格</label><input type="text" id="style-price"></div>';
        html += '<div class="form-group"><label>徽章文字</label><input type="text" id="style-badge"></div>';
        html += '</div>';
        // 徽章类型
        html += '<div class="form-group"><label>徽章类型</label><select id="style-badgeClass"><option value="">无</option><option value="hot">热销</option></select></div>';
        // 颜色、适合人群
        html += '<div class="form-row">';
        html += '<div class="form-group"><label>颜色</label><input type="text" id="style-color"></div>';
        html += '<div class="form-group"><label>适合人群</label><input type="text" id="style-crowd"></div>';
        html += '</div>';
        // 盘玩难度
        html += '<div class="form-group"><label>盘玩难度</label><input type="text" id="style-diff" placeholder="如 ★★"></div>';
        // 图片关键词
        html += '<div class="form-group"><label>图片关键词</label><input type="text" id="style-imgPrompt"></div>';
        // 样式图片上传
        html += '<div class="form-group"><label>样式图片</label>';
        html += '<div class="img-upload-area">';
        html += '<img id="style-img-preview" src="" class="img-preview" style="display:none;">';
        html += '<input type="file" id="style-img-file" accept="image/*" onchange="Admin.uploadImage(\'style\')">';
        html += '<input type="hidden" id="style-img-path" value="">';
        html += '<p class="form-hint">上传图片后优先显示，不上传则使用关键词生成</p>';
        html += '</div></div>';
        // 操作按钮
        html += '<div class="modal-actions">';
        html += '<button class="btn" id="style-save">保存</button>';
        html += '<button class="btn btn-outline" id="style-cancel">取消</button>';
        html += '</div>';
        html += '</div>';
        html += '</div>';

        var wrapper = document.createElement('div');
        wrapper.innerHTML = html;
        document.body.appendChild(wrapper.firstChild);

        // 绑定保存/取消按钮
        var saveBtn = document.getElementById('style-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', function () {
                self.saveStyle();
            });
        }
        var cancelBtn = document.getElementById('style-cancel');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', function () {
                self.hideStyleModal();
            });
        }
    },

    /* ============ 工具函数 ============ */
    _esc: function (s) {
        if (s === null || s === undefined) return '';
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    _parseSpecs: function (text) {
        var result = [];
        if (!text) return result;
        var lines = String(text).split('\n');
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (!line) continue;
            var idx = line.indexOf('|');
            if (idx >= 0) {
                result.push([line.substring(0, idx).trim(), line.substring(idx + 1).trim()]);
            } else {
                result.push([line, '']);
            }
        }
        return result;
    },

    _specsToText: function (specs) {
        if (!specs || !specs.length) return '';
        var lines = [];
        for (var i = 0; i < specs.length; i++) {
            var key = specs[i][0] || '';
            var value = specs[i][1] || '';
            lines.push(key + '|' + value);
        }
        return lines.join('\n');
    }
};
