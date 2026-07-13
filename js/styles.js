/* ========== 样式视图渲染 ========== */
var StylesView = {
    render: function (type) {
        App.currentType = type || 'xingyue';
        var d = DATA[App.currentType] || DATA.xingyue;
        var styles = d.styles || [];

        // 更新页面标题、标签、返回链接
        document.title = '手串雅集 - ' + d.name + ' 其他样式';
        var label = document.getElementById('styles-label');
        var subtitle = document.getElementById('styles-subtitle');
        var back = document.getElementById('back-detail');
        if (label) label.textContent = d.name;
        if (subtitle) subtitle.textContent = d.name + ' · 不同材料与形制';
        if (back) back.dataset.type = App.currentType;

        // 渲染样式卡片列表
        var grid = document.getElementById('styles-grid');
        var html = '';
        for (var i = 0; i < styles.length; i++) {
            var s = styles[i];
            var imgSrc = getStyleImage(s);
            var badgeHtml = s.badge ? '<span class="badge ' + s.badgeClass + '">' + s.badge + '</span>' : '';
            html += '<div class="card style-card">' +
                badgeHtml +
                '<img src="' + imgSrc + '" alt="' + s.name + '">' +
                '<div class="card-body">' +
                    '<h3>' + s.name + '</h3>' +
                    '<p>' + s.desc + '</p>' +
                    '<div class="spec-row"><span>规格：' + s.spec + '</span><span>等级：' + s.grade + '</span></div>' +
                    '<div class="spec-row"><span class="price">¥ ' + s.price + '</span><a href="#" class="more-link" style="color:var(--color-wood);">咨询 →</a></div>' +
                '</div>' +
            '</div>';
        }
        grid.innerHTML = html;

        // 渲染样式对比表
        var compareWrap = document.getElementById('styles-compare');
        var compareHtml = '<table class="compare-table">' +
            '<tr><th>样式</th><th>颜色</th><th>适合人群</th><th>盘玩难度</th><th>参考价</th></tr>';
        for (var j = 0; j < styles.length; j++) {
            var st = styles[j];
            compareHtml += '<tr>' +
                '<td class="name">' + st.name + '</td>' +
                '<td>' + st.color + '</td>' +
                '<td>' + st.crowd + '</td>' +
                '<td>' + st.diff + '</td>' +
                '<td>¥ ' + st.price + '</td>' +
            '</tr>';
        }
        compareHtml += '</table>';
        compareWrap.innerHTML = compareHtml;
    }
};
