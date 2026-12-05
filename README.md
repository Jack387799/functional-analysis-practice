# 泛函分析随机题库

从[鱼栋一 / Y-D-1 的随机练习页面](https://y-d-1.github.io/exams/practice/)导入，共 56 道题目及 56 份解析。

导入时间为 2026-12-05T09:18:44+08:00。源接口记录的题库更新时间为 2026-06-21T23:53:50.339663+00:00。

数据文件为同目录的 questions.json，questions 对象以原站题目编号为键。每条记录包含 id、subject、content 和 solution。题干与解析保留接口返回原文和 LaTeX，署名、来源与导入信息记录在 source 对象中。此文件的 questions 结构可用于作者公开的 build_practice_kv.py 转换脚本。

完整导入了原站泛函分析科目的题目，其中包含 Hilbert 空间及后续内容。网页按主要知识点添加章节与知识点筛选，包含跨章节内容的题目按主要主题归类。

已核对总量、编号唯一性、题目与解析配对、非空字段，以及导入前后的原文一致性。原始数学内容尚未逐题校订。

用户于 2026-12-05 在聊天中确认已获复用授权。原站 README 注明资料用于学习交流，请勿商用。原站保留的 MIT 软件许可与题库内容的授权范围需结合作者授权说明使用。

[源仓库说明](https://github.com/Y-D-1/Y-D-1.github.io#readme) · [源部署说明](https://github.com/Y-D-1/Y-D-1.github.io/blob/master/worker/README.md)

数据文件 SHA-256 为 f893bc30109308dfaa10e478adc341232e6a3a83adf757f22b80baf2aefb9d87。


## 随机练习网页

访问 https://jack387799.github.io/functional-analysis-practice/ 。

默认范围为前三章，共 38 题。可切换全部 56 题、单章或知识点，并选择随机练习、按题号练习、薄弱题复习。同轮随机抽题不重复，完成一轮后重新洗牌，支持回看上一题和展开解析。

掌握程度可标记为不会、不熟、掌握。记录保存在当前浏览器，使用导出、导入功能备份或迁移到其他设备。导入时按修改时间合并已有记录。

网页显示层修复了 FA-1 的一处公式分隔符、FA-37 的矩阵换行和 FA-52 的公式分隔符。questions.json 保留原文。FA-1 原解析还存在数学符号疑点，页面已注明，所有原解析尚未逐题校订。

页面为静态 HTML、CSS 和 JavaScript，数学公式使用 MathJax 3.2.2。字体及公式组件由外部 CDN 提供。公式组件不可用时显示 LaTeX 原文并提示刷新。

本地预览可在本目录运行 python3 -m http.server 8765，再访问 http://localhost:8765 。发布使用 GitHub Pages 的 main 分支根目录。
