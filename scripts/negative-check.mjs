#!/usr/bin/env node
/**
 * 失败长相（mutation check）：故意把业务规则改错，确认单测真的会红。
 * 如果改错了规则测试仍然全绿，说明测试没有守住这条规则。
 *
 * 用法：node scripts/negative-check.mjs
 * 退出码：0 = 两个变异都被测试抓住且恢复后全绿；1 = 有变异没被抓住或恢复后仍失败。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const ANSI = /\u001b\[[0-9;]*m/g;
// 直接用 node 跑本地 vitest，避免 Windows 上 spawn npx.cmd 需要 shell 而静默失败。
const run = (args) => {
  const result = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', ...args], {
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.replace(ANSI, '');
  return { code: result.status ?? 1, output };
};

const firstFailure = (output) => {
  const line = output.split(/\r?\n/).find((row) => /AssertionError|FAIL |× /.test(row));
  return (line ?? '(no assertion line)').trim().slice(0, 120);
};

const mutants = [
  {
    id: 'M1',
    title: '停留天数边界：days > threshold 改成 days >= threshold',
    file: 'src/lib/board.ts',
    from: '  return days > threshold;',
    to: '  return days >= threshold;',
    spec: 'tests/board.test.ts',
  },
  {
    id: 'M2',
    title: '禁止拖回：canDragFrom 对已关闭也返回 true',
    file: 'src/lib/board.ts',
    from: "  return stage !== 'closed';",
    to: '  return true;',
    spec: 'tests/flow.test.ts',
  },
];

let failed = 0;
for (const mutant of mutants) {
  const original = readFileSync(mutant.file, 'utf8');
  if (!original.includes(mutant.from)) {
    console.log(`[negative] ${mutant.id} SKIP 未找到待替换代码：${mutant.from.trim()}`);
    failed += 1;
    continue;
  }
  try {
    writeFileSync(mutant.file, original.replace(mutant.from, mutant.to), 'utf8');
    const result = run(['run', mutant.spec, '--reporter=dot']);
    const caught = result.code !== 0;
    console.log(
      `[negative] ${mutant.id} ${mutant.title} | cmd=vitest run ${mutant.spec} | exit=${result.code} | ${caught ? 'FAILED_AS_EXPECTED' : 'NOT_CAUGHT'} | firstFail=${caught ? firstFailure(result.output) : '(still green)'}`,
    );
    if (!caught) failed += 1;
  } finally {
    writeFileSync(mutant.file, original, 'utf8');
  }
}

const restored = run(['run', '--reporter=dot']);
const green = restored.code === 0;
const summary = /Tests\s+(\d+) passed/.exec(restored.output)?.[1] ?? '?';
console.log(`[negative] RESTORE 还原后全量单测 | cmd=vitest run | exit=${restored.code} | ${green ? 'PASS' : 'FAIL'} | tests_passed=${summary}`);
if (!green) failed += 1;

console.log(`[negative] ${failed === 0 ? 'ALL_MUTANTS_CAUGHT' : `UNCAUGHT=${failed}`}`);
process.exit(failed === 0 ? 0 : 1);