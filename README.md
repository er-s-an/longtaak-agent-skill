# Long Task Agent Skill

基于 Anthropic Long-Running Agent Harness 的双 Agent 长任务管理模式，支持跨 session 持久化执行复杂软件开发任务。

## 原理

将复杂任务分解为两个角色：
- **Initializer Agent**（架构师）：Session 1 负责创建详细的功能清单和项目规格
- **Coding Agent**（构建者）：Session 2+ 负责逐个实现功能并验证

通过共享状态文件（Source of Truth）实现跨 session 状态持久化。

## 安装配置

### 1. 克隆到 Claude Code skills 目录

```bash
# Windows
cd %USERPROFILE%\.claude\skills
git clone https://github.com/er-s-an/longtaak-agent-skill.git long-task-agent

# Mac/Linux
cd ~/.claude/skills
git clone https://github.com/er-s-an/longtaak-agent-skill.git long-task-agent
```

### 2. 验证文件结构

确保目录结构如下：
```
long-task-agent/
├── SKILL.md          # 详细文档
├── index.js          # 入口脚本
├── skill.yaml        # 配置文件
└── README.md         # 本文件
```

### 3. 重启 Claude Code

Skill 会在启动时自动加载。

## 使用方法

### 启动新任务

```
/long-task-agent init <项目名称>
```

Claude 会进入 Initializer 模式，自动创建：
- `app_spec.txt` - 项目规格说明
- `feature_list.json` - 200+ 详细测试用例
- `init.sh` - 环境启动脚本
- `claude-progress.txt` - 进度日志

### 恢复已有任务

```
/long-task-agent resume
```

Claude 会进入 Coding Agent 模式，自动：
1. 读取项目状态和进度
2. 验证已完成功能（回归测试）
3. 继续实现下一个待办功能

### 查看任务状态

```
/long-task-agent status
```

显示当前任务进度统计。

## 工作流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Session 1  │────▶│  Session 2+ │────▶│  Session N  │
│ Initializer │     │   Coding    │     │   Coding    │
│   (初始化)   │     │  (开发中)    │     │  (收尾)     │
└─────────────┘     └─────────────┘     └─────────────┘
       │                    │                    │
       ▼                    ▼                    ▼
┌─────────────────────────────────────────────────────────┐
│              共享状态文件 (Source of Truth)               │
│  • feature_list.json    - 功能清单 & 测试用例            │
│  • app_spec.txt         - 项目规格说明                   │
│  • claude-progress.txt  - 进度日志 & 交接笔记            │
│  • init.sh              - 环境启动脚本                   │
│  • git commits          - 代码状态                       │
└─────────────────────────────────────────────────────────┘
```

## 核心文件说明

### feature_list.json

唯一真相源，包含所有功能的详细测试用例：

```json
[
  {
    "category": "functional",
    "description": "用户可以通过邮箱和密码登录",
    "steps": [
      "Step 1: 打开登录页面",
      "Step 2: 输入有效邮箱地址",
      "Step 3: 输入密码",
      "Step 4: 点击登录按钮",
      "Step 5: 验证跳转到仪表盘"
    ],
    "passes": false
  }
]
```

**重要约束：**
- 只能修改 `passes` 字段（`false → true`）
- 不能删除或修改测试内容
- 功能一旦定义，永不改变

### claude-progress.txt

Session 间的交接笔记，记录：
- 已完成的功能
- 当前进行中的任务
- 发现的问题
- 下个 session 的建议

### app_spec.txt

项目规格说明书，包含：
- 项目概述
- 技术栈
- 核心功能列表
- 设计要求
- 交付标准

## 最佳实践

1. **Session 1 必须完整** - 不要急于开始编码，先创建完善的功能清单
2. **一次只做一件事** - Coding Agent 每次只实现一个功能
3. **必须通过测试** - 每个功能必须通过浏览器自动化验证（截图）
4. **及时提交** - 完成功能后立即提交，并更新进度日志
5. **优先修复回归** - 发现回归问题时，优先修复再继续新功能

## 故障排除

### Skill 未加载
- 检查文件是否在 `~/.claude/skills/long-task-agent/` 目录
- 确认 `skill.yaml` 格式正确
- 重启 Claude Code

### 命令无响应
- 检查当前目录是否在项目根目录
- 确认 `feature_list.json` 存在

### 状态丢失
- 所有状态保存在 git 提交和进度日志中
- 确保每次 session 结束前提交并更新 `claude-progress.txt`

## 参考

- [Anthropic Autonomous Coding Quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/autonomous-coding)
- [Claude Code Skills Documentation](https://docs.anthropic.com/en/docs/claude-code/skills)

---

**作者：** er-s-an
**协议：** MIT
