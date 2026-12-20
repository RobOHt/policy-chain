import { spawn } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function sendRpc(requests: Record<string, unknown>[]): Promise<Record<string, unknown>[]> {
  return new Promise((resolve, reject) => {
    const tsxBin = path.resolve(
      process.cwd(),
      'node_modules',
      '.bin',
      process.platform === 'win32' ? 'tsx.cmd' : 'tsx',
    );
    const child = spawn(tsxBin, ['mcp/server.ts'], {
      cwd: process.cwd(),
      shell: process.platform === 'win32',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0 && stdout.trim() === '') {
        reject(new Error(`MCP exited ${code}: ${stderr}`));
        return;
      }
      const parsed = stdout
        .split(/\r?\n/)
        .filter((l) => l.trim().startsWith('{'))
        .map((l) => JSON.parse(l) as Record<string, unknown>);
      resolve(parsed);
    });
    for (const r of requests) {
      child.stdin.write(JSON.stringify(r) + '\n');
    }
    child.stdin.end();
  });
}

describe('PolicyChain Stdio MCP Server', () => {
  it('lists all 4 read-only tools and resolves an OPCF 49 query', async () => {
    const responses = await sendRpc([
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'resolve_coverage_chain',
          arguments: {
            question: 'Client signed OPCF 49 and was rear-ended at 0% fault. Can they claim from the at-fault driver\'s insurer?',
            policyDate: '2026-09-15',
          },
        },
      },
    ]);

    const listRes = responses.find((r) => r.id === 2) as {
      result: { tools: Array<{ name: string; annotations: { readOnlyHint: boolean } }> };
    };
    expect(listRes.result.tools.map((t) => t.name)).toEqual([
      'route_insurance_question',
      'resolve_coverage_chain',
      'check_bind_eo_gaps',
      'lookup_clause',
    ]);
    expect(listRes.result.tools.every((t) => t.annotations.readOnlyHint)).toBe(true);

    const callRes = responses.find((r) => r.id === 3) as {
      result: { content: Array<{ text: string }> };
    };
    const payload = JSON.parse(callRes.result.content[0].text) as {
      verdict: string;
      answerHeadline: string;
    };
    expect(payload.verdict).toBe('ANSWERABLE');
    expect(payload.answerHeadline).toMatch(/no\s+recovery/i);
  }, 15000);
});
