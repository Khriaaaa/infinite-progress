# 发布「无限进步」指南

本指南说明如何将 `infinite-progress` 插件发布到 GitHub 仓库。

## 1. 创建 GitHub 仓库

```bash
# 使用 GitHub CLI 自动创建（需已登录 gh）
gh repo create infinite-progress --public --source . --description "DeepSeek Harness 自我学习插件「无限进步」：跨会话持续学习" --push

# 或者手动：
# 1. 在 github.com 上新建仓库 infinite-progress
# 2. 推送到远端
git add .
git commit -m "init: 无限进步 self-learning plugin"
git remote add origin git@github.com:<你的账号>/infinite-progress.git
git push -u origin main
```

## 2. 通过 DeepSeek 插件市场发布（若需要）

若希望上架 [DeepSeek 插件生态市场](https://deepseek.stream/plugins)，按市场要求提交 `plugin.json` 元数据和仓库地址。

## 3. 校验插件

```bash
# 语法校验
node --check index.js
node --check client.js

# DSH 校验
dsh plugin check ./infinite-progress
```

## 4. 版本发布

每次改动后更新 `package.json` 和 `plugin.json` 的 `version` 字段，并打 tag：

```bash
git tag v0.1.0
git push --tags
```

## 5. 本地装载验证

```bash
dsh plugin add "/path/to/infinite-progress"
```

---

## 许可与作者

- 作者：MinLinking
- 协议：MIT
