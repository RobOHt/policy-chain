import readline from 'node:readline';
import { CLAUSE_BY_ID, CLAUSES } from '../src/corpus/clauses';
import { getNeighborEdges } from '../src/corpus/graph';
import { comparePipelines } from '../src/engine/compare';
import { runPolicyChain } from '../src/engine/graphKr';
import { routeQuestion } from '../src/engine/router';
import { runBindEoAudit } from '../src/eo/checker';
import type { BindSchedule } from '../src/eo/types';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const TOOLS = [
  {
    name: 'route_insurance_question',
    description:
      'Classify an Ontario insurance question by jurisdiction, line of business, effective date, explicit OPCF/OAP forms, coverage families, and whether the corpus is sufficient to answer.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'Broker or client underwriting question.' },
        policyDate: {
          type: 'string',
          description: 'ISO policy effective date (YYYY-MM-DD), e.g. 2026-09-15.',
        },
      },
      required: ['question'],
    },
  },
  {
    name: 'resolve_coverage_chain',
    description:
      'Resolve an Ontario auto insurance question via PolicyChain dependency-graph retrieval, effective-date filtering, and missing-answer abstention gating, with verbatim FSRA citations and Naive RAG comparison.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'Underwriting or coverage question.' },
        policyDate: {
          type: 'string',
          description: 'ISO effective date (YYYY-MM-DD). Defaults to 2026-12-20.',
        },
        includeNaiveComparison: {
          type: 'boolean',
          description: 'Include side-by-side Naive Top-K RAG comparison.',
        },
      },
      required: ['question'],
    },
  },
  {
    name: 'check_bind_eo_gaps',
    description:
      'Audit a client call/SMS transcript against a proposed Ontario auto bind schedule to flag coverage gaps, illegal endorsement combinations, and missing written forms (OPCF 49, OPCF 47R, OPCF 28A) before bind.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        transcript: { type: 'string', description: 'Client conversation or submission text.' },
        schedule: { type: 'object', description: 'Proposed BindSchedule fields.' },
      },
      required: ['transcript', 'schedule'],
    },
  },
  {
    name: 'lookup_clause',
    description:
      'Fetch a specific verbatim official FSRA Ontario auto clause by clause ID (e.g., OPCF49-1, OAP1-4.1.1, OPCF47R-2, OPCF28A-1) along with its connected dependency edges.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        clauseId: {
          type: 'string',
          description: 'Exact clause ID, or omit to list all indexed clause IDs.',
        },
      },
    },
  },
];

function handleToolCall(name: string, args: Record<string, unknown>) {
  if (name === 'route_insurance_question') {
    const question = String(args.question ?? '');
    const policyDate = String(args.policyDate ?? '2026-12-20');
    return routeQuestion(question, policyDate);
  }
  if (name === 'resolve_coverage_chain') {
    const question = String(args.question ?? '');
    const policyDate = String(args.policyDate ?? '2026-12-20');
    if (args.includeNaiveComparison) {
      return comparePipelines(question, policyDate);
    }
    return runPolicyChain(question, policyDate, { enableSufficiencyGate: true });
  }
  if (name === 'check_bind_eo_gaps') {
    const transcript = String(args.transcript ?? '');
    const schedule = args.schedule as BindSchedule;
    return runBindEoAudit(transcript, schedule);
  }
  if (name === 'lookup_clause') {
    const clauseId = args.clauseId ? String(args.clauseId) : null;
    if (!clauseId) {
      return {
        clauses: CLAUSES.map((c) => ({
          id: c.id,
          formCode: c.formCode,
          section: c.section,
          title: c.title,
          effectiveFrom: c.effectiveFrom,
          effectiveUntil: c.effectiveUntil,
        })),
      };
    }
    const clause = CLAUSE_BY_ID[clauseId];
    if (!clause) {
      return { error: `Unknown clauseId: ${clauseId}` };
    }
    return {
      clause,
      edges: getNeighborEdges(clauseId),
    };
  }
  throw new Error(`Unknown tool: ${name}`);
}

function send(msg: Record<string, unknown>) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let req: JsonRpcRequest;
  try {
    req = JSON.parse(line) as JsonRpcRequest;
  } catch {
    return;
  }

  if (req.method === 'notifications/initialized') return;

  try {
    if (req.method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: { name: 'policy-chain', version: '1.0.0' },
          capabilities: { tools: {} },
        },
      });
      return;
    }

    if (req.method === 'tools/list') {
      send({
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: { tools: TOOLS },
      });
      return;
    }

    if (req.method === 'tools/call') {
      const params = req.params ?? {};
      const toolName = String(params.name ?? '');
      const toolArgs = (params.arguments ?? {}) as Record<string, unknown>;
      const output = handleToolCall(toolName, toolArgs);
      send({
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
        },
      });
      return;
    }

    send({
      jsonrpc: '2.0',
      id: req.id ?? null,
      error: { code: -32601, message: `Method not found: ${req.method}` },
    });
  } catch (err) {
    send({
      jsonrpc: '2.0',
      id: req.id ?? null,
      error: {
        code: -32603,
        message: err instanceof Error ? err.message : String(err),
      },
    });
  }
});
