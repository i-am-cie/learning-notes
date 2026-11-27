# 学习笔记

自己上课和自学的一些笔记，整理出来方便以后翻。

## 📚 目录

### 数据结构与算法

- [链表笔记](./data-structures/linked-list.md) — 单链表结构、反转链表、快慢指针找中间节点与环检测

### Python

- [装饰器笔记](./python/decorators.md) — 函数装饰器、带参数装饰器、`functools.wraps`

### SQL

- [窗口函数笔记](./sql/window-functions.md) — `ROW_NUMBER` / `RANK` / `DENSE_RANK`、`SUM() OVER`、用 CTE 过滤窗口结果

> 操作系统、AI / 大模型等主题还在整理中，建好目录后再补进上面的索引。

## 📝 说明

都是自己上课记的，可能有不对的地方，欢迎指正。
随缘更新，想到啥写啥。

## ✅ 校验

本地无需安装依赖，Node 18+ 即可：

```bash
node tools/check-notes.mjs
```

脚本会检查：Markdown 相对链接的目标是否存在、代码围栏是否成对闭合、每篇笔记是否有一级标题、README 索引条目是否指向真实文件。同一个检查也在 GitHub Actions 上运行（push / PR 到 `main`）。
