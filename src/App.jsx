import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { OFFICIAL_FILINGS } from './data/sampleFilings.js';
import { analyzeCompanyFilings } from './utils/filingAnalyzer.js';
import TreasuryNav from './components/TreasuryNav.jsx';
import HeroDashboard from './components/HeroDashboard.jsx';
import StoryBenefits from './components/StoryBenefits.jsx';
import StoryScenesStage from './components/StoryScenesStage.jsx';
import YearTimeline from './components/YearTimeline.jsx';
import GovernanceAndDebt from './components/GovernanceAndDebt.jsx';
import DarkAuditSection from './components/DarkAuditSection.jsx';
import EdgeCaseCtaAndFooter from './components/EdgeCaseCtaAndFooter.jsx';
import EmptyAndErrorStates from './components/EmptyAndErrorStates.jsx';
import JsonInspectorModal from './components/JsonInspectorModal.jsx';

const INITIAL_JSON_TEXT = JSON.stringify(OFFICIAL_FILINGS, null, 2);

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Root application styled in the Teal Treasury aesthetic:
 * - Warm cream paper canvas, deep-teal ink, olive-gold accents, and lilac pills
 * - Scoped GSAP ScrollTrigger animations (safe under prefers-reduced-motion)
 * - Live switching between Tarangini Packaging, Empty, Broken, and 100+ Long inputs
 */
export default function App() {
  const [rawJsonText, setRawJsonText] = useState(INITIAL_JSON_TEXT);
  const [activePresetLabel, setActivePresetLabel] = useState('Tarangini (Default)');
  const [unitMode, setUnitMode] = useState('auto');
  const [applyUnitFix, setApplyUnitFix] = useState(true);
  const [selectedFy, setSelectedFy] = useState(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const rootRef = useRef(null);
  const sentinelRef = useRef(null);

  const analysis = useMemo(
    () => analyzeCompanyFilings(rawJsonText, { applyUnitFix }),
    [rawJsonText, applyUnitFix]
  );

  // Track top sentinel to toggle frosted sticky navigation surface
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scoped GSAP ScrollTrigger animations for hero, scroll-inked story, dial, and wordmark
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger);
    const q = gsap.utils.selector(root);
    const one = (sel) => q(sel)[0];
    const mm = gsap.matchMedia();

    mm.add(
      { motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 900px)' },
      (ctx) => {
        const { motion, wide } = ctx.conditions;
        if (!motion) return;

        // Top gold scroll-progress hairline
        const progressEl = one('.ttl-progress');
        if (progressEl) {
          gsap.fromTo(
            progressEl,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.3 },
            }
          );
        }

        // Hero word rise + bezel entrance (only when full dashboard is mounted)
        if (one('.ttl-hero-word')) {
          const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
          intro
            .from(q('.ttl-hero-word'), { yPercent: 118, rotate: 2, duration: 1.0, stagger: 0.045 })
            .from(q('.ttl-hero-fade'), { y: 16, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, '-=0.7')
            .from(q('.ttl-device-wrap'), { y: 90, autoAlpha: 0, duration: 1.1 }, '-=0.65')
            .from(q('.ttl-float'), { x: 50, autoAlpha: 0, duration: 0.9, stagger: 0.12 }, '-=0.8');
        }

        const device = one('.ttl-device');
        if (device) {
          gsap.fromTo(
            device,
            { rotateX: wide ? 18 : 8, scale: wide ? 0.92 : 0.97 },
            {
              rotateX: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: one('.ttl-device-wrap'),
                start: 'top 95%',
                end: wide ? 'top 20%' : 'top 42%',
                scrub: 0.7,
              },
            }
          );
        }

        if (wide && one('.ttl-hero')) {
          q('.ttl-float-in').forEach((el, i) =>
            gsap.to(el, {
              y: -55 - i * 45,
              rotate: i ? 2 : -2,
              ease: 'none',
              scrollTrigger: {
                trigger: one('.ttl-hero'),
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            })
          );
        }

        // Word-by-word scroll reveal on the 1-minute story
        const words = q('.ttl-bword');
        if (words.length && one('.ttl-benefits-text')) {
          gsap.fromTo(
            words,
            { opacity: 0.16 },
            {
              opacity: 1,
              stagger: 0.04,
              ease: 'none',
              scrollTrigger: {
                trigger: one('.ttl-benefits-text'),
                start: 'top 84%',
                end: 'bottom 52%',
                scrub: true,
              },
            }
          );
        }

        if (q('.ttl-stat-rule').length && one('.ttl-stats')) {
          gsap.fromTo(
            q('.ttl-stat-rule'),
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 1.0,
              ease: 'power3.inOut',
              stagger: 0.12,
              scrollTrigger: { trigger: one('.ttl-stats'), start: 'top 86%', once: true },
            }
          );
        }

        // Scroll-rotating mechanical dial
        const opCard = one('.ttl-op');
        if (opCard) {
          gsap.to(q('.ttl-dial-ticks'), {
            rotation: 140,
            svgOrigin: '160 160',
            ease: 'none',
            scrollTrigger: { trigger: opCard, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
          });
          gsap.to(q('.ttl-dial-ring'), {
            rotation: -210,
            svgOrigin: '160 160',
            ease: 'none',
            scrollTrigger: { trigger: opCard, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
          });
        }

        // Rising giant FileSure footer letters
        const bigMark = one('.ttl-bigmark');
        if (bigMark) {
          gsap.from(q('.ttl-bigmark span'), {
            yPercent: 105,
            ease: 'none',
            stagger: 0.04,
            scrollTrigger: { trigger: bigMark, start: 'top bottom', end: 'bottom bottom', scrub: 0.5 },
          });
        }
      }
    );

    let timer = 0;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            clearTimeout(timer);
            timer = window.setTimeout(() => ScrollTrigger.refresh(), 160);
          })
        : null;
    ro?.observe(root);

    return () => {
      ro?.disconnect();
      clearTimeout(timer);
      mm.revert();
    };
  }, [analysis.status, analysis.company]);

  const handleNavigate = useCallback(
    (href) => (e) => {
      if (!href || !href.startsWith('#')) return;
      const root = rootRef.current;
      if (!root) return;
      const id = href.slice(1);
      const target =
        id === 'top' || id === ''
          ? root
          : root.querySelector(`[data-sec="${id}"]`) || document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    },
    []
  );

  const handleApplyRawJson = (nextText, presetLabel = 'Custom JSON') => {
    setRawJsonText(nextText);
    setActivePresetLabel(presetLabel);
    setSelectedFy(null);
  };

  const handleResetToDefault = () => {
    setRawJsonText(INITIAL_JSON_TEXT);
    setActivePresetLabel('Tarangini (Default)');
    setApplyUnitFix(true);
    setSelectedFy(null);
  };

  const handleSelectPreset = (preset) => {
    handleApplyRawJson(preset.getRawText(), preset.label);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearBlank = () => {
    handleApplyRawJson('', 'Blank Input');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div ref={rootRef} className="ttl-root flex flex-col" data-sec="top">
      <span ref={sentinelRef} className="ttl-sentinel" aria-hidden="true" />

      <TreasuryNav
        scrolled={scrolled}
        unitMode={unitMode}
        onUnitModeChange={setUnitMode}
        onOpenInspector={() => setIsInspectorOpen(true)}
        activePresetLabel={activePresetLabel}
        onNavigate={handleNavigate}
        showSectionLinks={analysis.status === 'ok'}
      />

      <main className="flex-1">
        {analysis.status !== 'ok' ? (
          <EmptyAndErrorStates
            analysis={analysis}
            onOpenInspector={() => setIsInspectorOpen(true)}
            onResetToDefault={handleResetToDefault}
          />
        ) : (
          <>
            <HeroDashboard
              analysis={analysis}
              unitMode={unitMode}
              applyUnitFix={applyUnitFix}
              onToggleUnitFix={() => setApplyUnitFix((prev) => !prev)}
              selectedFy={selectedFy}
              onSelectFy={setSelectedFy}
              onOpenInspector={() => setIsInspectorOpen(true)}
              onNavigate={handleNavigate}
            />

            <StoryBenefits analysis={analysis} unitMode={unitMode} />

            <StoryScenesStage
              analysis={analysis}
              unitMode={unitMode}
              applyUnitFix={applyUnitFix}
              onToggleUnitFix={() => setApplyUnitFix((prev) => !prev)}
              selectedFy={selectedFy}
              onSelectFy={setSelectedFy}
            />

            <YearTimeline
              key={`timeline-${analysis.company}-${analysis.cleanedCount}`}
              analysis={analysis}
              unitMode={unitMode}
              selectedFy={selectedFy}
              onSelectFy={setSelectedFy}
            />

            <GovernanceAndDebt
              governance={analysis.governance}
              loanAnalysis={analysis.loanAnalysis}
              missingAnnualReturnYears={analysis.missingAnnualReturnYears}
              unitMode={unitMode}
            />

            <DarkAuditSection
              key={`audit-${analysis.company}-${analysis.issues.length}`}
              analysis={analysis}
              unitMode={unitMode}
            />
          </>
        )}
      </main>

      <EdgeCaseCtaAndFooter
        activePresetLabel={activePresetLabel}
        onSelectPreset={handleSelectPreset}
        onClearBlank={handleClearBlank}
        onOpenInspector={() => setIsInspectorOpen(true)}
        onNavigate={handleNavigate}
      />

      <JsonInspectorModal
        isOpen={isInspectorOpen}
        rawJsonText={rawJsonText}
        activePresetLabel={activePresetLabel}
        onApplyRawJson={handleApplyRawJson}
        onClose={() => setIsInspectorOpen(false)}
      />
    </div>
  );
}
