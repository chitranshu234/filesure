import { useEffect, useRef, useState } from 'react';
import { ArrowRight, FileJson2, Menu, X } from 'lucide-react';

const UNIT_OPTIONS = [
  { id: 'auto', label: 'Auto' },
  { id: 'lakhs', label: 'Lakhs' },
  { id: 'crores', label: 'Crores' },
];

const SECTION_LINKS = [
  { label: '1-Min Story', href: '#story' },
  { label: 'Deep Dive', href: '#deep-dive' },
  { label: 'Timeline', href: '#timeline' },
  { label: 'Data Audit', href: '#data-hygiene' },
];

/**
 * Custom geometric FileSure vault mark matching the Teal Treasury visual style.
 */
export function FileSureMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="#0f3238" />
      <path d="M10 9.5h12v3.4h-8.2v3.1h6.8v3.2h-6.8V23H10z" fill="#f5f4ee" />
      <circle cx="21.5" cy="21" r="2" fill="#8c7b33" />
    </svg>
  );
}

/**
 * Sticky top navigation with frosted glass blur on scroll, section anchors,
 * currency scale switcher, JSON edge-case button, and a gold scroll-progress bar.
 */
export default function TreasuryNav({
  scrolled,
  unitMode,
  onUnitModeChange,
  onOpenInspector,
  activePresetLabel,
  onNavigate,
  showSectionLinks,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!sheetOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setSheetOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [sheetOpen]);

  const handleNavClick = (href) => (e) => {
    setSheetOpen(false);
    onNavigate(href)(e);
  };

  return (
    <header className="ttl-nav" data-scrolled={scrolled ? 'true' : undefined}>
      <div className="ttl-nav-in" ref={containerRef}>
        <a href="#top" onClick={handleNavClick('#top')} className="ttl-brand shrink-0">
          <FileSureMark size={24} />
          <span>FileSure</span>
          <span className="hidden rounded-full border border-[#e2e0d6] bg-white px-2 py-0.5 text-[11px] font-medium text-[#66726f] sm:inline">
            Company Story
          </span>
        </a>

        {/* Desktop section links */}
        {showSectionLinks && (
          <nav className="ttl-nav-links" aria-label="Page sections">
            {SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleNavClick(item.href)}
                className="ttl-nav-link"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        {/* Right controls: unit switcher + JSON edge-case drawer trigger */}
        <div className="ttl-nav-end">
          <div className="ttl-seg" role="group" aria-label="Display currency scale">
            {UNIT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-selected={unitMode === opt.id}
                onClick={() => onUnitModeChange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenInspector}
            className="ttl-btn ttl-btn-dark ttl-btn-sm hidden sm:inline-flex"
            title="Inspect raw JSON or test empty, broken, and 100+ filing presets"
          >
            <FileJson2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>JSON &amp; Tests</span>
            {activePresetLabel !== 'Tarangini (Default)' && (
              <span className="rounded-full bg-[#8c7b33] px-1.5 py-0.5 text-[10px] text-white">
                Custom
              </span>
            )}
          </button>

          <button
            type="button"
            className="ttl-burger cursor-pointer"
            aria-label={sheetOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen((open) => !open)}
          >
            {sheetOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile slide-down sheet */}
        <div className="ttl-sheet" data-open={sheetOpen ? 'true' : undefined}>
          {showSectionLinks &&
            SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleNavClick(item.href)}
                tabIndex={sheetOpen ? 0 : -1}
                className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-[#10292d] hover:bg-[#f5f4ee]"
              >
                <span>{item.label}</span>
                <ArrowRight className="h-4 w-4 text-[#66726f]" aria-hidden="true" />
              </a>
            ))}
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              onOpenInspector();
            }}
            tabIndex={sheetOpen ? 0 : -1}
            className="mt-1 flex w-full items-center justify-between rounded-xl bg-[#0f3238] px-3 py-3 text-sm font-medium text-white cursor-pointer"
          >
            <span>JSON &amp; Edge-Case Tester</span>
            <FileJson2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Gold progress bar driven by GSAP ScrollTrigger */}
      <span className="ttl-progress" aria-hidden="true" />
    </header>
  );
}
