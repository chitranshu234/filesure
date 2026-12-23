import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ArrowRight, FileJson2, Trash2 } from 'lucide-react';
import { EDGE_CASE_PRESETS } from '../data/sampleFilings.js';

/**
 * Scroll-rotating mechanical SVG dial modeled after Teal Treasury's Operating card.
 */
function AuditDial() {
  const ticks = Array.from({ length: 72 }, (_, i) => i);
  return (
    <svg className="ttl-dial" viewBox="0 0 320 320" width="240" height="240" aria-hidden="true">
      <circle cx="160" cy="160" r="152" fill="none" stroke="#93aaa6" strokeOpacity="0.32" />
      <g className="ttl-dial-ticks">
        {ticks.map((i) => {
          const a = (i / ticks.length) * Math.PI * 2;
          const isMajor = i % 6 === 0;
          const r1 = isMajor ? 128 : 136;
          return (
            <line
              key={i}
              x1={160 + Math.cos(a) * r1}
              y1={160 + Math.sin(a) * r1}
              x2={160 + Math.cos(a) * 146}
              y2={160 + Math.sin(a) * 146}
              stroke="#eef2ec"
              strokeOpacity={isMajor ? 0.72 : 0.3}
              strokeWidth={isMajor ? 1.6 : 1}
            />
          );
        })}
      </g>
      <g className="ttl-dial-ring">
        <circle
          cx="160"
          cy="160"
          r="112"
          fill="none"
          stroke="#93aaa6"
          strokeOpacity="0.4"
          strokeDasharray="2 6"
        />
        <circle cx="160" cy="48" r="5" fill="#8c7b33" />
        <circle cx="272" cy="160" r="3" fill="#eef2ec" />
      </g>
      <circle cx="160" cy="160" r="88" fill="none" stroke="#93aaa6" strokeOpacity="0.28" />
      <circle cx="160" cy="160" r="64" fill="#cdc8f6" />
      <g
        transform="translate(136 136)"
        fill="none"
        stroke="#1e1a44"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M6 42h36M10 42V18l14-10 14 10v24M18 42V30h12v12" />
        <circle cx="24" cy="20" r="3" fill="#8c7b33" stroke="none" />
      </g>
    </svg>
  );
}

/**
 * Combines the pointer-lit Edge-Case Playground CTA card, the Deep-Teal Dial card,
 * and the Editorial Footer with the rising giant FileSure wordmark.
 */
export default function EdgeCaseCtaAndFooter({
  activePresetLabel,
  onSelectPreset,
  onClearBlank,
  onOpenInspector,
  onNavigate,
}) {
  const cardRef = useRef(null);

  // Subtle pointer-following glow blobs inside the CTA card
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const blobs = Array.from(card.querySelectorAll('.ttl-blob'));
    const movers = blobs.map((b, i) => ({
      x: gsap.quickTo(b, 'x', { duration: 1.4 + i * 0.45, ease: 'power3.out' }),
      y: gsap.quickTo(b, 'y', { duration: 1.4 + i * 0.45, ease: 'power3.out' }),
    }));

    const handleMove = (e) => {
      const r = card.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2;
      const dy = e.clientY - r.top - r.height / 2;
      movers.forEach((m, i) => {
        const factor = [0.32, -0.22, 0.16][i] ?? 0.2;
        m.x(dx * factor);
        m.y(dy * factor);
      });
    };

    card.addEventListener('pointermove', handleMove);
    return () => {
      card.removeEventListener('pointermove', handleMove);
      blobs.forEach((b) => gsap.killTweensOf(b));
    };
  }, []);

  return (
    <>
      {/* Pointer-Lit Edge-Case Playground Card */}
      <section className="ttl-sec py-10">
        <div className="ttl-wrap">
          <div className="ttl-cta" ref={cardRef}>
            <span className="ttl-blob ttl-blob-a" aria-hidden="true" />
            <span className="ttl-blob ttl-blob-b" aria-hidden="true" />
            <span className="ttl-blob ttl-blob-c" aria-hidden="true" />
            <span className="ttl-grain" aria-hidden="true" />

            <div className="relative z-10 max-w-2xl p-7 sm:p-12">
              <h2 className="ttl-h2 text-[#10292d]">
                Test empty, broken, or <span className="ttl-gold">100+ filing</span> inputs
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#10292d]/80">
                Try how this page behaves when JSON is empty, syntactically malformed, partially
                corrupted, or spans 25 years with ultra-long company names.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {EDGE_CASE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`rounded-full px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      activePresetLabel === preset.label
                        ? 'bg-[#0f3238] text-white'
                        : 'border border-white/70 bg-white/60 text-[#10292d] hover:bg-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onClearBlank}
                  className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    activePresetLabel === 'Blank Input'
                      ? 'bg-[#b3412e] text-white'
                      : 'border border-white/70 bg-white/60 text-[#10292d] hover:bg-white'
                  }`}
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Blank Input
                </button>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={onOpenInspector}
                  className="ttl-btn ttl-btn-dark"
                >
                  <FileJson2 className="h-4 w-4" aria-hidden="true" />
                  Open Full JSON Editor
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Deep-Teal Operating Card with Rotating Dial */}
      <section className="pb-16">
        <div className="ttl-wrap">
          <div className="ttl-op">
            <div className="space-y-4">
              <h2 className="ttl-h2 text-[#eef2ec]">
                Built for CAs, lawyers &amp; <span className="ttl-gold">business owners</span>
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-[#93aaa6]">
                Every Indian financial figure is formatted using 2,2,3 lakh/crore grouping, every
                revision and duplicate is preserved in the audit log, and nothing breaks on a
                390px phone screen.
              </p>
              <a
                href="#dashboard"
                onClick={onNavigate('#dashboard')}
                className="inline-flex items-center gap-2 text-sm text-[#eef2ec] underline decoration-white/35 underline-offset-4 hover:decoration-[#8c7b33]"
              >
                Back to top dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <div className="flex justify-center">
              <AuditDial />
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Footer + Giant Rising Wordmark */}
      <footer className="ttl-foot">
        <div className="ttl-wrap">
          <div className="flex flex-col justify-between gap-4 border-b border-[#e2e0d6] pb-6 text-xs text-[#66726f] sm:flex-row sm:items-center">
            <p>
              <strong className="font-medium text-[#10292d]">FileSure · Company Filing Story</strong>{' '}
              — Built with React, Tailwind CSS, and GSAP ScrollTrigger.
            </p>
            <button
              type="button"
              onClick={onOpenInspector}
              className="self-start font-medium text-[#10292d] underline underline-offset-4 hover:text-[#8c7b33] sm:self-auto cursor-pointer"
            >
              Inspect or upload JSON →
            </button>
          </div>
          <p className="mt-4 max-w-4xl text-[11.5px] leading-relaxed text-[#66726f]">
            Prepared by Chitranshu Pandey · Sample records for Tarangini Packaging Private Limited
            and stress-test presets are fictional data provided for evaluation. Anomalies are
            detected algorithmically from uploaded or pasted filings JSON without silently altering
            source figures.
          </p>
        </div>

        <div className="ttl-bigmark" aria-hidden="true">
          {'FileSure'.split('').map((ch, idx) => (
            <span key={idx}>{ch}</span>
          ))}
        </div>
      </footer>
    </>
  );
}
