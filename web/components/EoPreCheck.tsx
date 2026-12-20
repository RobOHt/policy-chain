import { useMemo, useState } from 'react';
import { runBindEoAudit } from '../../src/eo/checker';
import { EO_PRESETS } from '../../src/eo/presets';
import type { BindSchedule } from '../../src/eo/types';

const SCHEDULE_TOGGLES: Array<{ key: keyof BindSchedule; label: string }> = [
  { key: 'isRenewal', label: 'Existing Policy Renewal' },
  { key: 'isFinancedOrLeased', label: 'Vehicle Is Financed / Leased' },
  { key: 'hasCollisionOrAllPerils', label: 'Collision / All Perils Attached' },
  { key: 'hasOpcf49OptOut', label: 'OPCF 49 (DCPD Opt-Out) Attached' },
  { key: 'hasOpcf49SignedForm', label: 'OPCF 49 Signed Form on File' },
  { key: 'hasOpcf28aExcludedDriver', label: 'OPCF 28A (Excluded Driver) Attached' },
  { key: 'hasOpcf28aBothSignatures', label: 'OPCF 28A Signed by BOTH Parties' },
  { key: 'hasOptionalSabsIncomeReplacement', label: 'Optional SABS Income Replacement' },
  { key: 'hasWrittenSabsDeclination', label: 'Signed OPCF 47R Written SABS Declination' },
  { key: 'hasOpcf27NonOwned', label: 'OPCF 27 (Non-Owned / Rental Auto)' },
  { key: 'hasOpcf20RentalReplacement', label: 'OPCF 20 (Transportation Replacement)' },
  { key: 'hasOpcf43DepreciationWaiver', label: 'OPCF 43 (Waiver of Depreciation)' },
  { key: 'hasOpcf38ElectronicsScheduled', label: 'OPCF 38 (Electronics Scheduled >$1,500)' },
  { key: 'hasCommercialOrRideshareEndorsement', label: 'Rideshare / Delivery Endorsement' },
  { key: 'hasOpcf16Suspension', label: 'OPCF 16 (Suspension Active)' },
  { key: 'hasOpcf17Reinstatement', label: 'OPCF 17 (Reinstatement Issued)' },
];

export function EoPreCheck() {
  const [presetId, setPresetId] = useState<string>(EO_PRESETS[0].id);
  const [transcript, setTranscript] = useState<string>(EO_PRESETS[0].transcript);
  const [schedule, setSchedule] = useState<BindSchedule>({ ...EO_PRESETS[0].schedule });

  const audit = useMemo(() => runBindEoAudit(transcript, schedule), [transcript, schedule]);

  const handleSelectPreset = (id: string) => {
    const p = EO_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setTranscript(p.transcript);
    setSchedule({ ...p.schedule });
  };

  const toggleBool = (key: keyof BindSchedule) => {
    setSchedule((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const statusMeta =
    audit.overallStatus === 'BLOCK_BIND'
      ? { label: 'BLOCK BIND · Critical E&O Exposure', cls: 'badge-red' }
      : audit.overallStatus === 'REVIEW_BEFORE_BIND'
        ? { label: 'REVIEW BEFORE BIND · Coverage Gap Flagged', cls: 'badge-amber' }
        : { label: 'CLEAR TO BIND · 0 E&O Flags', cls: 'badge-green' };

  return (
    <div>
      <section className="card">
        <h2>Bind-Time E&amp;O Pre-Check (Same-Day Call &amp; Submission Audit)</h2>
        <p className="muted">
          Cross-checks what the client disclosed or was promised on a call/SMS thread against the
          proposed Ontario auto bind schedule and governing FSRA rules before the policy goes out.
          Toggle any endorsement checkbox to watch E&amp;O flags resolve live.
        </p>

        <div className="preset-strip" role="group" aria-label="Bind-time E&O scenarios">
          {EO_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`preset-btn ${presetId === p.id ? 'active' : ''}`}
              onClick={() => handleSelectPreset(p.id)}
            >
              {p.title}
            </button>
          ))}
        </div>
      </section>

      <div className="eo-grid">
        <section className="card">
          <h3>Client Call / SMS Transcript &amp; Proposed Bind Schedule</h3>
          <textarea
            aria-label="Client call or SMS transcript"
            className="query-input"
            style={{ minHeight: 120 }}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
          />

          <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <label htmlFor="eo-effective-date" style={{ fontSize: 12.5, fontWeight: 600 }}>
              Bind Effective Date:
            </label>
            <input
              id="eo-effective-date"
              type="date"
              value={schedule.policyEffectiveDate}
              onChange={(e) =>
                setSchedule((prev) => ({ ...prev, policyEffectiveDate: e.target.value }))
              }
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                border: '1px solid var(--border-strong)',
                fontFamily: 'inherit',
              }}
            />
            <span className="muted">
              {schedule.policyEffectiveDate >= '2026-07-01'
                ? 'Post-July 1, 2026 SABS rules active'
                : 'Pre-July 1, 2026 SABS rules active'}
            </span>
          </div>

          <div className="schedule-grid">
            {SCHEDULE_TOGGLES.map((t) => (
              <label key={t.key} className="check-item">
                <input
                  type="checkbox"
                  checked={Boolean(schedule[t.key])}
                  onChange={() => toggleBool(t.key)}
                />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="col-header">
            <div>
              <h3 style={{ margin: 0 }}>Pre-Bind Compliance Verdict</h3>
              <span className="muted">
                {audit.checkedRuleCount} statutory &amp; endorsement checks executed
              </span>
            </div>
            <span className={`badge ${statusMeta.cls}`}>{statusMeta.label}</span>
          </div>

          {audit.findings.length === 0 ? (
            <div className="alert-item green">
              <strong>Clear to Bind:</strong> No contradictions, missing written declinations, or
              unendorsed risk exposures detected between the transcript and proposed bind schedule.
            </div>
          ) : (
            audit.findings.map((f) => (
              <div key={f.id} className={`finding-card ${f.severity}`}>
                <div className="clause-card-head">
                  <strong style={{ fontSize: 14 }}>{f.title}</strong>
                  <span
                    className={`badge ${
                      f.severity === 'CRITICAL'
                        ? 'badge-red'
                        : f.severity === 'HIGH'
                          ? 'badge-amber'
                          : 'badge-blue'
                    }`}
                  >
                    {f.severity} · {f.id}
                  </span>
                </div>
                <p style={{ fontSize: 12.5, margin: '6px 0', color: 'var(--text-muted)' }}>
                  <strong>Transcript trigger:</strong> &ldquo;{f.transcriptEvidence}&rdquo;
                </p>
                <p style={{ fontSize: 12.5, margin: '6px 0' }}>
                  <strong>Bind mismatch:</strong> {f.bindMismatch}
                </p>
                <p style={{ fontSize: 12.5, margin: '6px 0', color: 'var(--green)' }}>
                  <strong>Action before bind:</strong> {f.requiredAction}
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  {f.governingClauses.map((c) => (
                    <a
                      key={c.id}
                      href={c.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="badge badge-neutral"
                    >
                      {c.formCode} ({c.section}) ↗
                    </a>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
