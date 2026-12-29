#!/usr/bin/env node
/**
 * AI 工作区框架健康自检脚本（零依赖 Node ESM）
 * 校验内容：
 * 1. 核心治理与知识库文件完整性
 * 2. AGENTS.md 字节数（预警 16 KB，硬上限 24 KB）及避免与 GEMINI.md 重复注入
 * 3. .gitignore 包含 handoff/ 忽略保护
 * 4. .agents/skills/<name>/SKILL.md 的 YAML Frontmatter（name/description/目录名一致）
 * 5. AGENTS.md / README.md / docs/ / .agents/skills/ 内所有 Markdown 相对路径链接有效性
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const RULE_WARN_BYTES = 16_000;
const RULE_HARD_LIMIT_BYTES = 24_000;

const errors = [];
const warnings = [];
const passed = [];

function rel(absPath) {
  return path.relative(ROOT, absPath).replace(/\\/g, '/');
}

function walkMarkdownFiles(dirAbs, out = []) {
  if (!fs.existsSync(dirAbs)) return out;
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const full = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      walkMarkdownFiles(full, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      out.push(full);
    }
  }
  return out;
}

function checkRequiredFiles() {
  const required = [
    'AGENTS.md',
    'README.md',
    '.gitignore',
    'docs/00-VISION.md',
    'docs/01-ARCHITECTURE.md',
    'docs/02-ROADMAP.md',
    'docs/ai/WORKFLOW.md',
    'docs/adr/README.md',
    'docs/design/README.md',
    'docs/tasks/README.md',
    'docs/qa/README.md',
    'docs/_templates/ADR_TEMPLATE.md',
    'docs/_templates/FEATURE_SPEC_TEMPLATE.md',
    'docs/_templates/TASK_BRIEF_TEMPLATE.md',
    'docs/_templates/QA_REPORT_TEMPLATE.md',
  ];

  let missing = 0;
  for (const item of required) {
    const abs = path.join(ROOT, item);
    if (!fs.existsSync(abs)) {
      errors.push(`缺少必要框架文件: ${item}`);
      missing++;
    }
  }
  if (missing === 0) {
    passed.push(`必要框架与模板文件齐全 (${required.length} 项)`);
  }
}

function checkAgentsRuleBudget() {
  const agentsPath = path.join(ROOT, 'AGENTS.md');
  if (!fs.existsSync(agentsPath)) return;

  const bytes = fs.statSync(agentsPath).size;
  if (bytes > RULE_HARD_LIMIT_BYTES) {
    errors.push(
      `AGENTS.md 体积超出 24,000 字节硬上限（当前 ${bytes} B），请将详细流程下沉至 .agents/skills/ 或 docs/`
    );
  } else if (bytes > RULE_WARN_BYTES) {
    warnings.push(
      `AGENTS.md 体积偏大（当前 ${bytes} B，建议保持在 ${RULE_WARN_BYTES} B 以内以节省常驻上下文预算）`
    );
  } else {
    passed.push(`AGENTS.md 体积健康 (${bytes} B / 24,000 B 上限)`);
  }

  const geminiPath = path.join(ROOT, 'GEMINI.md');
  if (fs.existsSync(geminiPath)) {
    warnings.push(
      '根目录同时存在 AGENTS.md 与 GEMINI.md；若内容重复会造成双份规则注入，建议只保留 AGENTS.md'
    );
  }
}

function checkGitignore() {
  const gitignorePath = path.join(ROOT, '.gitignore');
  if (!fs.existsSync(gitignorePath)) return;

  const content = fs.readFileSync(gitignorePath, 'utf8');
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  if (!lines.some((l) => l === 'handoff/' || l === 'handoff' || l === '/handoff/')) {
    errors.push('.gitignore 未忽略 handoff/ 目录，可能导致会话临时状态被误提交');
  } else {
    passed.push('.gitignore 已配置 handoff/ 忽略保护');
  }
}

function parseFrontmatter(markdown) {
  const normalized = markdown.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) return null;

  const rawBlock = normalized.slice(4, endIdx);
  const fields = {};
  const lines = rawBlock.split('\n');
  let currentKey = null;
  let multiline = [];

  function flush() {
    if (currentKey !== null) {
      fields[currentKey] = multiline.join(' ').trim();
    }
    currentKey = null;
    multiline = [];
  }

  for (const line of lines) {
    const keyMatch = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (keyMatch && !line.startsWith(' ') && !line.startsWith('\t')) {
      flush();
      const [, key, rest] = keyMatch;
      const trimmed = rest.trim();
      if (trimmed === '>' || trimmed === '>-' || trimmed === '|' || trimmed === '|-') {
        currentKey = key;
        multiline = [];
      } else {
        fields[key] = trimmed.replace(/^['"]|['"]$/g, '');
      }
    } else if (currentKey !== null) {
      multiline.push(line.trim());
    }
  }
  flush();
  return fields;
}

function checkSkills() {
  const skillsRoot = path.join(ROOT, '.agents', 'skills');
  if (!fs.existsSync(skillsRoot)) {
    errors.push('缺少技能目录: .agents/skills');
    return;
  }

  const entries = fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory());

  if (entries.length === 0) {
    warnings.push('.agents/skills/ 下暂无已定义的项目技能');
    return;
  }

  let validCount = 0;
  for (const dir of entries) {
    const skillDir = path.join(skillsRoot, dir.name);
    const skillMd = path.join(skillDir, 'SKILL.md');
    if (!fs.existsSync(skillMd)) {
      errors.push(`技能目录缺少 SKILL.md: ${rel(skillDir)}`);
      continue;
    }

    const content = fs.readFileSync(skillMd, 'utf8');
    const fm = parseFrontmatter(content);
    if (!fm) {
      errors.push(`SKILL.md 缺少合法 YAML Frontmatter: ${rel(skillMd)}`);
      continue;
    }

    let ok = true;
    if (!fm.name) {
      errors.push(`SKILL.md 缺少 name 字段: ${rel(skillMd)}`);
      ok = false;
    } else {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fm.name)) {
        errors.push(`SKILL.md 的 name 须为小写连字符格式: ${rel(skillMd)} (实际: ${fm.name})`);
        ok = false;
      }
      if (fm.name !== dir.name) {
        errors.push(`SKILL.md 的 name (${fm.name}) 与目录名 (${dir.name}) 不一致: ${rel(skillMd)}`);
        ok = false;
      }
    }

    if (!fm.description || fm.description.length < 15) {
      errors.push(`SKILL.md 缺少足够清晰的 description 字段: ${rel(skillMd)}`);
      ok = false;
    }

    if (ok) validCount++;
  }

  if (validCount === entries.length) {
    passed.push(`所有项目技能校验通过 (${validCount} 个: ${entries.map((e) => e.name).join(', ')})`);
  }
}

function stripCodeBlocksAndInlineCode(md) {
  let out = md.replace(/\r\n/g, '\n');
  out = out.replace(/```[\s\S]*?```/g, '');
  out = out.replace(/`[^`\n]+`/g, '');
  return out;
}

function checkMarkdownLinks() {
  const files = [];
  for (const rootFile of ['AGENTS.md', 'README.md']) {
    const abs = path.join(ROOT, rootFile);
    if (fs.existsSync(abs)) files.push(abs);
  }
  walkMarkdownFiles(path.join(ROOT, 'docs'), files);
  walkMarkdownFiles(path.join(ROOT, '.agents', 'skills'), files);

  const linkRegex = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let checkedLinks = 0;
  let brokenLinks = 0;

  for (const fileAbs of files) {
    const raw = fs.readFileSync(fileAbs, 'utf8');
    const clean = stripCodeBlocksAndInlineCode(raw);
    let match;
    while ((match = linkRegex.exec(clean)) !== null) {
      const target = match[1].trim();
      if (
        !target ||
        target.startsWith('#') ||
        /^(?:https?:|mailto:|file:|conversation:)/i.test(target)
      ) {
        continue;
      }

      checkedLinks++;
      const cleanTarget = target.split('#')[0].split('?')[0];
      if (!cleanTarget) continue;

      const resolved = path.resolve(path.dirname(fileAbs), decodeURIComponent(cleanTarget));
      if (!fs.existsSync(resolved)) {
        errors.push(`Markdown 相对链接失效: ${rel(fileAbs)} -> ${target}`);
        brokenLinks++;
      }
    }
  }

  if (brokenLinks === 0) {
    passed.push(`Markdown 相对链接校验通过 (扫描 ${files.length} 个文件，验证 ${checkedLinks} 条链接)`);
  }
}

checkRequiredFiles();
checkAgentsRuleBudget();
checkGitignore();
checkSkills();
checkMarkdownLinks();

console.log('=== AI 工作区框架自检报告 ===');
for (const item of passed) {
  console.log(`[PASS] ${item}`);
}
for (const item of warnings) {
  console.log(`[WARN] ${item}`);
}
for (const item of errors) {
  console.log(`[FAIL] ${item}`);
}

if (errors.length > 0) {
  console.error(`\n自检失败：发现 ${errors.length} 项错误，${warnings.length} 项警告。`);
  process.exit(1);
}

console.log(`\n自检通过：${passed.length} 项通过，${warnings.length} 项警告。`);
