#!/usr/bin/env node
/**
 * Long Task Agent - 基于 Anthropic 双 Agent 模式的长任务管理
 *
 * 使用方式:
 *   /long-task-agent init <task-name>    - 初始化新任务
 *   /long-task-agent resume              - 恢复任务状态
 *   /long-task-agent status              - 查看当前状态
 *   /long-task-agent next                - 获取下一个功能
 *   /long-task-agent checkpoint <msg>    - 记录检查点
 */

const fs = require('fs');
const path = require('path');

const PROGRESS_FILE = 'claude-progress.txt';
const FEATURE_FILE = 'feature-list.json';

function loadFeatureList() {
  if (!fs.existsSync(FEATURE_FILE)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(FEATURE_FILE, 'utf-8'));
}

function loadProgress() {
  if (!fs.existsSync(PROGRESS_FILE)) {
    return null;
  }
  return fs.readFileSync(PROGRESS_FILE, 'utf-8');
}

function saveFeatureList(data) {
  fs.writeFileSync(FEATURE_FILE, JSON.stringify(data, null, 2));
}

function initTask(taskName) {
  const now = new Date().toISOString();

  // 创建 feature-list.json
  const featureList = {
    project: taskName,
    total_features: 0,
    completed: 0,
    features: [],
    created_at: now,
    updated_at: now
  };
  saveFeatureList(featureList);

  // 创建 claude-progress.txt
  const progress = `# 任务进度日志

## 项目信息
- 项目名称: ${taskName}
- 开始时间: ${now.split('T')[0]}
- 当前 session: 1

## 已完成
（暂无）

## 待办事项
（待 Initializer 规划）

## Session 交接笔记
### 当前状态
- 任务刚初始化，等待 Initializer 规划

### 建议
1. 分析任务需求
2. 拆解功能点
3. 创建 feature-list.json
4. 制定开发计划
`;
  fs.writeFileSync(PROGRESS_FILE, progress);

  console.log(`✅ 任务 "${taskName}" 初始化完成`);
  console.log(`📁 创建文件:`);
  console.log(`   - ${FEATURE_FILE}`);
  console.log(`   - ${PROGRESS_FILE}`);
  console.log('');
  console.log('下一步: 作为 Initializer Agent，分析任务并填充功能清单');
}

function resumeTask() {
  const features = loadFeatureList();
  const progress = loadProgress();

  if (!features || !progress) {
    console.log('❌ 未找到任务状态文件');
    console.log('   请先运行: /long-task-agent init <task-name>');
    process.exit(1);
  }

  console.log('📋 任务状态恢复');
  console.log('');
  console.log(`项目: ${features.project}`);
  console.log(`进度: ${features.completed}/${features.total_features} 功能完成`);
  console.log('');

  // 显示待办功能
  const pending = features.features.filter(f => f.status === 'pending');
  const inProgress = features.features.find(f => f.status === 'in_progress');

  if (inProgress) {
    console.log(`🔄 进行中: ${inProgress.name}`);
    console.log('');
  }

  if (pending.length > 0) {
    console.log('📌 待办功能:');
    pending.slice(0, 3).forEach((f, i) => {
      console.log(`   ${i + 1}. ${f.name}`);
    });
    if (pending.length > 3) {
      console.log(`   ... 还有 ${pending.length - 3} 个`);
    }
    console.log('');
  }

  console.log('💡 提示: 运行 /long-task-agent next 选择下一个功能');
}

function getNextFeature() {
  const features = loadFeatureList();
  if (!features) {
    console.log('❌ 未找到任务状态');
    process.exit(1);
  }

  // 优先返回进行中的
  const inProgress = features.features.find(f => f.status === 'in_progress');
  if (inProgress) {
    console.log(`🔄 继续功能: ${inProgress.name}`);
    console.log(`   ID: ${inProgress.id}`);
    return;
  }

  // 返回第一个待办
  const pending = features.features.filter(f => f.status === 'pending');
  if (pending.length === 0) {
    console.log('🎉 所有功能已完成！');
    return;
  }

  const next = pending[0];
  console.log(`📌 下一个功能: ${next.name}`);
  console.log(`   ID: ${next.id}`);
  console.log('');
  console.log('💡 建议: 将此功能标记为进行中');
}

function checkpoint(message) {
  const now = new Date().toISOString();
  const entry = `

## 检查点 (${now.split('T')[0]} ${now.split('T')[1].slice(0, 5)})
${message}
`;

  fs.appendFileSync(PROGRESS_FILE, entry);
  console.log('✅ 检查点已记录');
}

function showStatus() {
  const features = loadFeatureList();
  if (!features) {
    console.log('❌ 未找到任务状态');
    process.exit(1);
  }

  console.log('📊 任务状态');
  console.log('');
  console.log(`项目: ${features.project}`);
  console.log(`总功能: ${features.total_features}`);
  console.log(`已完成: ${features.completed}`);
  console.log(`进度: ${Math.round((features.completed / features.total_features) * 100)}%`);
  console.log('');

  console.log('功能列表:');
  features.features.forEach(f => {
    const icon = f.status === 'completed' ? '✅' :
                 f.status === 'in_progress' ? '🔄' : '⬜';
    console.log(`   ${icon} ${f.name}`);
  });
}

// 主命令处理
const command = process.argv[2];

switch (command) {
  case 'init':
    const taskName = process.argv[3] || 'unnamed-task';
    initTask(taskName);
    break;

  case 'resume':
    resumeTask();
    break;

  case 'status':
    showStatus();
    break;

  case 'next':
    getNextFeature();
    break;

  case 'checkpoint':
    const message = process.argv.slice(3).join(' ');
    if (!message) {
      console.log('❌ 请提供检查点消息');
      console.log('   用法: /long-task-agent checkpoint "完成登录接口"');
      process.exit(1);
    }
    checkpoint(message);
    break;

  default:
    console.log('长任务双 Agent 管理工具');
    console.log('');
    console.log('用法:');
    console.log('  /long-task-agent init <task-name>    初始化新任务');
    console.log('  /long-task-agent resume              恢复任务状态');
    console.log('  /long-task-agent status              查看当前状态');
    console.log('  /long-task-agent next                获取下一个功能');
    console.log('  /long-task-agent checkpoint <msg>    记录检查点');
    console.log('');
    console.log('更多信息: 查看 SKILL.md');
}
