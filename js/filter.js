/* ========== 种类筛选与动态渲染 ========== */
var Filter = {
    currentFilter: '全部',

    /* ============ 渲染筛选栏 ============ */
    renderBar: function () {
        var bar = document.getElementById('filter-bar');
        if (!bar) return;
        var html = '<span class="' + (this.currentFilter === '全部' ? 'active' : '') + '" data-filter="全部">全部</span>';
        for (var i = 0; i < CATEGORIES.length; i++) {
            var cat = CATEGORIES[i];
            html += '<span class="' + (this.currentFilter === cat ? 'active' : '') + '" data-filter="' + cat + '">' + cat + '</span>';
        }
        bar.innerHTML = html;
        this.setup();
        // 管理员登录后注入分类管理按钮
        if (typeof Admin !== 'undefined' && Admin.loggedIn) {
            Admin.injectCategoryControls();
        }
    },

    /* ============ 从 DATA 动态渲染手串卡片 ============ */
    render: function () {
        this.renderBar();
        var grid = document.getElementById('types-grid');
        if (!grid) return;
        var keys = Object.keys(DATA);
        var html = '';
        for (var i = 0; i < keys.length; i++) {
            var bid = keys[i];
            var b = DATA[bid] || {};
            var cat = b.category || '其他';
            var name = b.name || bid;
            var desc = b.shortDesc || (b.desc || '').substring(0, 30);
            var price = b.price || '';
            var imgSrc = getThumb(b);
            html += '<div class="card" data-cat="' + cat + '" data-bid="' + bid + '">';
            html += '<img src="' + imgSrc + '" alt="' + name + '">';
            html += '<div class="card-body">';
            html += '<h3>' + name + '</h3>';
            html += '<p>' + desc + '</p>';
            html += '<span class="tag">' + cat + '</span>';
            html += '<div class="meta">';
            html += '<span class="price">¥ ' + price + '</span>';
            html += '<a class="more-link" data-view="detail" data-type="' + bid + '">查看详情 →</a>';
            html += '</div>';
            html += '</div>';
            html += '</div>';
        }
        grid.innerHTML = html;
        // 应用当前筛选
        this.applyFilter(this.currentFilter);
        // 管理员登录后注入管理按钮
        if (typeof Admin !== 'undefined' && Admin.loggedIn) {
            Admin.injectTypesControls();
        }
    },

    /* ============ 应用筛选 ============ */
    applyFilter: function (filter) {
        this.currentFilter = filter;
        var cards = document.querySelectorAll('#types-grid .card');
        for (var j = 0; j < cards.length; j++) {
            var cat = cards[j].dataset.cat;
            if (filter === '全部' || cat === filter) {
                cards[j].style.display = '';
            } else {
                cards[j].style.display = 'none';
            }
        }
    },

    /* ============ 绑定筛选栏事件 ============ */
    setup: function () {
        var bar = document.getElementById('filter-bar');
        if (!bar) return;
        var self = this;
        var spans = bar.querySelectorAll('span[data-filter]');
        for (var i = 0; i < spans.length; i++) {
            spans[i].addEventListener('click', function () {
                for (var k = 0; k < spans.length; k++) spans[k].classList.remove('active');
                this.classList.add('active');
                self.applyFilter(this.dataset.filter);
            });
        }
    }
};
