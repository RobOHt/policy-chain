import { describe, expect, it } from 'vitest';
import { runBindEoAudit } from '../src/eo/checker';
import { EO_PRESETS } from '../src/eo/presets';

describe('Bind-Time E&O Pre-Check Engine', () => {
  it('blocks OPCF 49 on a financed vehicle and clears once corrected', () => {
    const preset = EO_PRESETS.find((p) => p.id === 'eo-opcf49-financed-trap')!;
    const blocked = runBindEoAudit(preset.transcript, preset.schedule);
    expect(blocked.overallStatus).toBe('BLOCK_BIND');
    expect(blocked.criticalCount).toBeGreaterThanOrEqual(3);

    // Fix the schedule and client understanding
    const fixed = runBindEoAudit(
      'Client: Okay, keep DCPD and Collision with OPCF 23A for my bank loan.',
      { ...preset.schedule, hasOpcf49OptOut: false, hasOpcf49SignedForm: false },
    );
    expect(fixed.overallStatus).toBe('CLEAR_TO_BIND');
  });

  it('blocks post-July 1, 2026 renewal dropping SABS without written declination', () => {
    const preset = EO_PRESETS.find((p) => p.id === 'eo-sabs-2026-renewal')!;
    const audit = runBindEoAudit(preset.transcript, preset.schedule);
    expect(audit.overallStatus).toBe('BLOCK_BIND');
    expect(audit.findings.map((f) => f.id)).toContain('EO-SABS-2026-RENEWAL-UNSIGNED');
  });

  it('clears the properly endorsed clean bind preset', () => {
    const clean = EO_PRESETS.find((p) => p.id === 'eo-clean-bind')!;
    const audit = runBindEoAudit(clean.transcript, clean.schedule);
    expect(audit.overallStatus).toBe('CLEAR_TO_BIND');
    expect(audit.findings).toHaveLength(0);
  });
});
