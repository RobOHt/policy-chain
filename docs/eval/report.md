# PolicyChain Evaluation Report

Generated: 2026-12-20T22:25:59.177Z
Total cases: 100 retrieval & abstention cases + 15 bind-time E&O audit cases (115 total).

## Pipeline Comparison

| Pipeline | Overall Accuracy | Answerable Acc | Abstention Acc | False-Confident Rate | Multi-Doc Recall | Avg Context Tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Naive Top-K RAG (BM25) | 46/100 (46%) | 59% | 0% | 100% | 73.2% | 1657 |
| BM25 + Lexical Rerank | 50/100 (50%) | 64.1% | 0% | 100% | 79.7% | 1653 |
| Dependency-Graph KR (No Abstention Gate) | 78/100 (78%) | 100% | 0% | 100% | 100% | 445 |
| PolicyChain (Graph KR + Sufficiency Gate) | 100/100 (100%) | 100% | 100% | 0% | 100% | 445 |

## Breakdown by Category

| Category | Naive Top-K RAG | BM25 + Rerank | Graph KR (No Gate) | PolicyChain (Full) |
| --- | ---: | ---: | ---: | ---: |
| single_hop | 14/15 (93.3%) | 14/15 (93.3%) | 15/15 (100%) | 15/15 (100%) |
| multi_doc_override | 12/26 (46.2%) | 16/26 (61.5%) | 26/26 (100%) | 26/26 (100%) |
| date_reform_2026_2027 | 10/18 (55.6%) | 10/18 (55.6%) | 18/18 (100%) | 18/18 (100%) |
| abstention_out_of_corpus | 0/20 (0%) | 0/20 (0%) | 0/20 (0%) | 20/20 (100%) |
| blind_colloquial | 10/21 (47.6%) | 10/21 (47.6%) | 19/21 (90.5%) | 21/21 (100%) |

## Bind-Time E&O Pre-Check Suite

Passed: **15/15 (100%)**
