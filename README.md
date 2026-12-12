# 冬日邮局

[拆开圣诞来信](https://luk61.github.io/snow-mail/)

左右滑动可以转动圣诞树。轻点树，灯光会拼成雪花。右上角的音符可以播放或暂停八音盒。

前端使用原生 WebGL、Canvas 和 Web Audio。所有页面资源随站点一起发布，不调用摄像头，支持减少动态效果的系统设置。无 WebGL 时使用本地预渲染的圣诞树和雪花。

本地预览可在本目录运行 `python3 -m http.server 8000`，然后打开 `http://localhost:8000/`。信件内容位于 index.html。

## 致谢

聚散与旋转的交互灵感来自 [moleculemmeng020425/christmas-tree](https://github.com/moleculemmeng020425/christmas-tree)，本页独立实现了树、灯光、雪花、冬夜小镇和配乐。

字体使用 [Great Vibes](https://github.com/google/fonts/tree/main/ofl/greatvibes) 和 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 的子集。授权见 LICENSE-font.txt 和 LICENSE-hans.txt。
