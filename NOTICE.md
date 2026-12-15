# 资料说明与使用范围

「大唐诗路」为独立学习项目。未为整个项目授予公开再分发许可。公开访问仅提供游戏体验。下列引用资料保留各自许可。

- 诗篇为古典唐诗，正文经过整理、简化与分句。诗题、题署、收录顺序、断句及读音可能与其他版本有异。诗句及小传参校 [chinese-poetry 唐诗三百首](https://github.com/chinese-poetry/chinese-poetry/blob/master/全唐诗/唐诗三百首.json) 与 [全唐诗作者资料](https://github.com/chinese-poetry/chinese-poetry/blob/master/全唐诗/authors.tang.json)。相应 MIT 许可及署名见 [licenses/chinese-poetry.txt](licenses/chinese-poetry.txt)，适用于对应来源部分。
- 独立编写了细读、词语提示、分段与亲子动作。逐字注音由工具辅助并经过局部复核。章法、主题和对读表达一种读法，允许补证和修订。
- 002、011、018、020、089 五幅图由内置 image_gen 生成。对应深度场使用 [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) 预计算，仓库不包含模型、训练集或推理服务。三版另有 294 幅新画、21 幅同诗关卡原画和 54 幅新增人物小像。创作画面与历史容貌、现场、确切服饰不能等同。
- 文化延伸链接仅在主动点击时访问。赏读页未打包第三方原图卡、注释与译赏截图。



## 诗路新增内容

- 山水、人物由内置 image_gen 生成，黄河线为虚构向导形象。角色肖像与画卷的地形、建筑均为艺术表达。
- 使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 的 WOFF 字形子集，版权归 Ma Shan Zheng Project Authors，适用 [SIL Open Font License 1.1](licenses/MaShanZheng-OFL.txt)。
- 三维地形采用 Mapzen Terrain Tiles（USGS / NOAA 等）及 Natural Earth 水系、海陆数据。四期黄河下游方向为概化教学示意。古人出行的完整路线、具体建筑位置和每一处河曲均未作精确复原。
- [742 年标注图](assets/journey/742-labeled.svg)采用 [Shibo77 底图](https://commons.wikimedia.org/wiki/File:742nian_Tang.svg)（CC0），该底图注明源自 [Yug 原作](https://commons.wikimedia.org/wiki/File:China,_742.svg)。本项目隐藏现代界线层，调整配色并新增中文标注、诗地和图例。此 SVG 单独按 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 提供。十五道名称参校[湖南省文史研究馆资料](https://css.hunan.gov.cn/css/tslm/hxws/wssy/20190101/wssw_23mgc/202207/t20220713_27556976.html)。历史示意图只供课堂学习。
- 本版 320 首诗、22 段诗站导读、59 段人物故事及 4 段河史由 [Kokoro v1.1 中文模型](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 离线合成。音色与年龄感为艺术演绎，多音字、断句与语气可能有偏差。背景琴音《江山入梦》和交互音效由程序创作。


