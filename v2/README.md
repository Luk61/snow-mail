# 圣诞人工降雪计划

[打开 2.0](https://luk61.github.io/snow-mail/v2/) · [冬日邮局原版](https://luk61.github.io/snow-mail/)

左右拖动转树，轻点树变出雪花。拆开三份礼物、点流星许愿，或打开圣诞预报申请增雪。相机按钮可以收藏树和雪花两张明信片。八音盒默认关闭。

树下的红、金、绿礼盒依次对应喜茶惊喜卡 1 张、圣诞大餐一顿、许愿一次。前两份由送礼人私下兑现，网页不提供商家兑换码。绿色礼盒与天空中的流星共用一颗许愿星，可以查看、修改和清除同一个愿望。

页面为独立的静态站点。在这个目录执行 `python3 -m http.server 8000`，打开 `http://localhost:8000/` 即可预览。文字见 index.html 和 plan.js。修改中文后需要更新字体子集或使用系统字体。

愿望存在浏览器本地存储中，可删除。浏览器禁用存储时只在当次页面保留。网站没有表单后端，不把愿望发给他人，不调用摄像头。两张明信片均为预先绘制的无个人信息版本。

## 极光小镇

手机与横屏分别加载适配构图的雪镇背景。圣诞老人和两只驯鹿在树旁出现，随后飞越小镇。申请增雪也会触发雪橇飞行。开启减少动态效果时保留静态雪橇。收藏的明信片使用相同风景。

## 实现

- pine.js 分批生成枝叶，用 WebGL 绘制松针、玻璃挂球、缎带、彩灯和雪花。无 WebGL 时使用预渲染图片。
- snow.js 跟随浏览器的刷新节奏绘制。转树惯性根据时间计算，星尘沿手指移动距离生成。阅读弹窗时暂停动画，持续掉帧时降低粒子数量和画布分辨率。
- music.js 使用 Web Audio 演奏原创八音盒旋律。全站音画资源同源加载，支持系统减少动态效果设置。
- 交互灵感来自 [moleculemmeng020425/christmas-tree](https://github.com/moleculemmeng020425/christmas-tree)。字体为 [Great Vibes](https://github.com/google/fonts/tree/main/ofl/greatvibes) 和 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 子集，授权见 LICENSE-font.txt 与 LICENSE-hans.txt。
