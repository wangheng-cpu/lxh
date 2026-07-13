/* ========== 主应用：视图切换与初始化 ========== */
var App = {
    currentType: 'xingyue',
    currentViewId: 'view-home',
    carouselTimer: null,
    views: null,
    navLinks: null,
    isAdmin: false,

    showView: function (viewId, type) {
        // 隐藏全部视图
        for (var i = 0; i < this.views.length; i++) {
            this.views[i].classList.remove('active');
        }
        // 显示目标视图
        var target = document.getElementById(viewId);
        if (target) target.classList.add('active');
        this.currentViewId = viewId;

        // 更新导航激活态（首页、种类）
        var navMap = { 'view-home': 'home', 'view-types': 'types' };
        for (var j = 0; j < this.navLinks.length; j++) {
            this.navLinks[j].classList.remove('active');
            if (this.navLinks[j].dataset.view === navMap[viewId]) {
                this.navLinks[j].classList.add('active');
            }
        }

        // 切换到种类视图时，渲染卡片
        if (viewId === 'view-types') {
            Filter.render();
        }
        // 切换到详情视图时，渲染对应手串
        if (viewId === 'view-detail') {
            Detail.render(type || this.currentType);
        }
        // 切换到样式视图时，渲染对应珠材的样式列表
        if (viewId === 'view-styles') {
            StylesView.render(type || this.currentType);
        }

        // 管理员登录后注入管理控件
        if (typeof Admin !== 'undefined' && Admin.loggedIn) {
            Admin.injectControls(viewId, type || this.currentType);
        }

        window.scrollTo(0, 0);
    },

    init: async function () {
        // 从后端加载数据
        await fetchData();

        this.views = document.querySelectorAll('.view');
        this.navLinks = document.querySelectorAll('.nav-links a');
        Filter.setup();
        Admin.init();
        // 全局点击委托
        document.addEventListener('click', function (e) {
            var el = e.target.closest('[data-view]');
            if (el && el.dataset.view) {
                e.preventDefault();
                var viewId = 'view-' + el.dataset.view;
                var type = el.dataset.type || App.currentType;
                App.showView(viewId, type);
            }
        });
        // 默认显示首页
        this.showView('view-home');
    }
};

// 初始化
App.init();
