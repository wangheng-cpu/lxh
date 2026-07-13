/* ========== 详情视图渲染 ========== */
var Detail = {
    render: function (type) {
        App.currentType = type || 'xingyue';
        var d = DATA[App.currentType] || DATA.xingyue;
        var imgs = getImages(d);
        var captions = ['整体鉴赏', '珠面纹理', '佩戴示意', '成串细节'];

        document.title = '手串雅集 - ' + d.name + ' 详细介绍';
        document.getElementById('crumb-name').textContent = d.name + ' · 详细介绍';
        document.getElementById('d-title').textContent = d.name;
        document.getElementById('d-enname').textContent = d.enName;
        document.getElementById('d-price').textContent = '¥ ' + d.price;
        document.getElementById('d-oldprice').textContent = '¥ ' + d.oldPrice;
        document.getElementById('d-desc').textContent = d.desc;
        document.getElementById('d-origin').innerHTML = d.origin;

        // 规格表
        var specHtml = '';
        for (var i = 0; i < d.specs.length; i++) {
            specHtml += '<tr><th>' + d.specs[i][0] + '</th><td>' + d.specs[i][1] + '</td></tr>';
        }
        document.getElementById('d-spec').innerHTML = specHtml;

        // 轮播图与指示点
        var track = document.getElementById('track');
        var dotsWrap = document.getElementById('dots');
        var trackHtml = '', dotsHtml = '';
        for (var j = 0; j < imgs.length; j++) {
            trackHtml += '<div class="slide"><img src="' + imgs[j] + '" alt="' + d.name + ' ' + (j + 1) + '"><div class="caption">' + captions[j] + '</div></div>';
            dotsHtml += '<span class="dot' + (j === 0 ? ' active' : '') + '" data-idx="' + j + '"></span>';
        }
        track.innerHTML = dotsWrap.innerHTML = '';
        track.innerHTML = trackHtml;
        dotsWrap.innerHTML = dotsHtml;
        document.getElementById('total').textContent = imgs.length;

        // 同步“查看同种其他样式”按钮的 data-type
        var goStyles = document.getElementById('go-styles');
        if (goStyles) goStyles.dataset.type = App.currentType;

        // 启动轮播
        Carousel.start(track, dotsWrap);
    }
};
