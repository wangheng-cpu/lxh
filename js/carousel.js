/* ========== 轮播交互 ========== */
var Carousel = {
    start: function (track, dotsWrap) {
        if (App.carouselTimer) clearInterval(App.carouselTimer);

        var slides = track.children;
        var total = slides.length;
        var idx = 0;
        var cur = document.getElementById('cur');
        var prevBtn = document.querySelector('#view-detail .carousel-btn.prev');
        var nextBtn = document.querySelector('#view-detail .carousel-btn.next');
        var carousel = document.getElementById('carousel');

        function go(n) {
            idx = (n + total) % total;
            track.style.transform = 'translateX(-' + (idx * 100) + '%)';
            if (cur) cur.textContent = idx + 1;
            for (var k = 0; k < dotsWrap.children.length; k++) {
                dotsWrap.children[k].className = (k === idx) ? 'dot active' : 'dot';
            }
        }
        function next() { go(idx + 1); }
        function prev() { go(idx - 1); }
        function resetAuto() { if (App.carouselTimer) clearInterval(App.carouselTimer); App.carouselTimer = setInterval(next, 4000); }

        // 绑定按钮（先移除旧监听，用克隆节点方式）
        if (nextBtn) {
            var newNext = nextBtn.cloneNode(true);
            nextBtn.parentNode.replaceChild(newNext, nextBtn);
            newNext.addEventListener('click', function () { next(); resetAuto(); });
        }
        if (prevBtn) {
            var newPrev = prevBtn.cloneNode(true);
            prevBtn.parentNode.replaceChild(newPrev, prevBtn);
            newPrev.addEventListener('click', function () { prev(); resetAuto(); });
        }
        // 绑定指示点
        for (var m = 0; m < dotsWrap.children.length; m++) {
            (function (n) {
                dotsWrap.children[n].addEventListener('click', function () { go(n); resetAuto(); });
            })(m);
        }
        // 悬停暂停
        if (carousel) {
            var newCar = carousel.cloneNode(true);
            // 不克隆整个 carousel，只重新绑定事件
            carousel.onmouseenter = function () { if (App.carouselTimer) clearInterval(App.carouselTimer); };
            carousel.onmouseleave = function () { resetAuto(); };
        }

        if (total > 0) { go(0); resetAuto(); }
    }
};
