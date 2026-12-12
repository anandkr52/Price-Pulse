import React, { useState } from 'react';
import { ArrowUp, ChevronDown } from 'lucide-react';
import { AppRoute, DataMode, LegalRoute, SectionId } from '../engine';
import { StorageStatus } from '../db';

export const FOOTER_CONFIG = {
  teamName: 'Track 3: Price Pulse',
  projectName: 'Price Pulse',
  contactEmail: '', // fill in before the demo
  repoUrl: '', // fill in before the demo
  demoUrl: '', // fill in before the demo
  year: 2026,
};

const IS_DEV_MODE = Boolean(
  typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV
);

export function scrollPageToTop() {
  if (typeof window === 'undefined') return;
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  window.scrollTo({
    top: 0,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
}

function FooterBrandMark({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        role="img"
        aria-label="Price Pulse logo"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="pp-g-footer" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2B4FD8" />
            <stop offset="1" stopColor="#1B328A" />
          </linearGradient>
        </defs>
        <path
          d="M12 8h22l22 22a4 4 0 0 1 0 5.6L35.6 56a4 4 0 0 1-5.6 0L8 34V12a4 4 0 0 1 4-4z"
          fill="url(#pp-g-footer)"
        />
        <circle cx="20" cy="20" r="3.6" fill="#FFC93C" />
        <polyline
          points="15 36 24 36 28 26 34 44 39 32 43 36 49 36"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-[20px] font-extrabold tracking-[-0.02em] leading-none">
        <span className="text-[#FFFFFF]">Price </span>
        <span className="text-[#FFC93C]">Pulse</span>
      </span>
    </span>
  );
}

export function formatShortDateTime(iso: string | null): string {
  if (!iso) return '11 Dec 2026';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '11 Dec 2026';
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function LandingFooter({
  storageStatus,
  dataMode,
  lastUploadFilename,
  lastSavedAt,
  onNavigateApp,
  onNavigateLegal,
  onScrollToSection,
  onOpenFormula,
  onOpenDataSources,
}: {
  storageStatus: StorageStatus;
  dataMode: DataMode;
  lastUploadFilename: string | null;
  lastSavedAt: string | null;
  onNavigateApp: (route: AppRoute) => void;
  onNavigateLegal: (route: LegalRoute) => void;
  onScrollToSection: (section: SectionId) => void;
  onOpenFormula: () => void;
  onOpenDataSources: () => void;
}) {
  const [openCol, setOpenCol] = useState<string | null>('product');

  const toggleCol = (id: string) => {
    setOpenCol((prev) => (prev === id ? null : id));
  };

  const renderConfiguredOrDevPlaceholder = (
    label: string,
    value: string,
    hrefPrefix = '',
    external = false
  ) => {
    const trimmed = value.trim();
    if (trimmed) {
      return (
        <a
          href={`${hrefPrefix}${trimmed}`}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline break-all"
        >
          {label}: {trimmed}
        </a>
      );
    }
    if (IS_DEV_MODE) {
      return (
        <span className="text-[13px] text-[#D5DEF0]/75">
          {label}: Add in config
        </span>
      );
    }
    return null;
  };

  const columns: {
    id: string;
    heading: string;
    items: React.ReactNode[];
  }[] = [
    {
      id: 'product',
      heading: 'Product',
      items: [
        <a
          key="open-app"
          href="#/app/overview"
          onClick={(e) => {
            e.preventDefault();
            onNavigateApp('overview');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Open app
        </a>,
        <a
          key="products"
          href="#/app/products"
          onClick={(e) => {
            e.preventDefault();
            onNavigateApp('products');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Products
        </a>,
        <a
          key="market"
          href="#/app/market"
          onClick={(e) => {
            e.preventDefault();
            onNavigateApp('market');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Market Intelligence
        </a>,
        <a
          key="trends"
          href="#/app/trends"
          onClick={(e) => {
            e.preventDefault();
            onNavigateApp('trends');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Price Trends
        </a>,
        <a
          key="reports"
          href="#/app/reports"
          onClick={(e) => {
            e.preventDefault();
            onNavigateApp('reports');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Reports
        </a>,
      ],
    },
    {
      id: 'learn',
      heading: 'Learn',
      items: [
        <a
          key="how-it-works"
          href="#how-it-works"
          onClick={(e) => {
            e.preventDefault();
            onScrollToSection('how-it-works');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          How it works
        </a>,
        <a
          key="features"
          href="#features"
          onClick={(e) => {
            e.preventDefault();
            onScrollToSection('features');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Features
        </a>,
        <a
          key="pricing"
          href="#pricing"
          onClick={(e) => {
            e.preventDefault();
            onScrollToSection('pricing');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Pricing
        </a>,
        <a
          key="faq"
          href="#faq"
          onClick={(e) => {
            e.preventDefault();
            onScrollToSection('faq');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          FAQ
        </a>,
      ],
    },
    {
      id: 'trust',
      heading: 'Trust',
      items: [
        <a
          key="data-sources-sec"
          href="#data-sources"
          onClick={(e) => {
            e.preventDefault();
            onScrollToSection('data-sources');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Data and legality
        </a>,
        <a
          key="data-sources-reg"
          href="#/app/settings"
          onClick={(e) => {
            e.preventDefault();
            onOpenDataSources();
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Data sources
        </a>,
        <button
          key="how-made"
          type="button"
          data-action="landing-footer-open-formula"
          onClick={onOpenFormula}
          className="text-left text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          How recommendations are made
        </button>,
        <a
          key="privacy"
          href="#/legal/privacy"
          onClick={(e) => {
            e.preventDefault();
            onNavigateLegal('privacy');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Privacy
        </a>,
        <a
          key="data-terms"
          href="#/legal/data-terms"
          onClick={(e) => {
            e.preventDefault();
            onNavigateLegal('data-terms');
          }}
          className="text-[14px] text-[#F4F7FC] hover:text-[#FFC93C] hover:underline"
        >
          Terms of data use
        </a>,
      ],
    },
    {
      id: 'contact',
      heading: 'Contact',
      items: [
        renderConfiguredOrDevPlaceholder(
          'Email',
          FOOTER_CONFIG.contactEmail,
          'mailto:'
        ),
        renderConfiguredOrDevPlaceholder(
          'Repository',
          FOOTER_CONFIG.repoUrl,
          '',
          true
        ),
        renderConfiguredOrDevPlaceholder(
          'Live demo',
          FOOTER_CONFIG.demoUrl,
          '',
          true
        ),
        <span key="team" className="text-[14px] text-[#F4F7FC]">
          Built for {FOOTER_CONFIG.teamName}
        </span>,
      ].filter(Boolean),
    },
  ];

  return (
    <footer
      role="contentinfo"
      className="bg-[#101B3F] text-[#F4F7FC] border-t border-white/12 pt-14 pb-10"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Top section: Left brand block + 4 link columns */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <FooterBrandMark size={30} />
            <p className="text-[15px] leading-[1.6] text-[#F4F7FC] max-w-[36ch]">
              Pricing advice for small online stores, with the reason shown for every price.
            </p>
            <p className="inline-block rounded-[6px] border border-white/25 px-3 py-1.5 text-[13px] font-medium text-[#FFC93C]">
              Sample data (synthetic) is used in this demo.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="lg:col-span-8 grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-8"
          >
            {columns.map((col) => {
              const isOpen = openCol === col.id;
              const panelId = `footer-col-${col.id}`;
              return (
                <div
                  key={col.id}
                  className="border-b border-white/12 md:border-b-0 py-1 md:py-0"
                >
                  {/* Mobile accordion toggle */}
                  <button
                    type="button"
                    data-action={`footer-accordion-${col.id}`}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    aria-label={`${col.heading} footer links`}
                    onClick={() => toggleCol(col.id)}
                    className="flex md:hidden w-full min-h-[44px] items-center justify-between py-2 text-left text-[15px] font-bold text-[#FFFFFF]"
                  >
                    <span>{col.heading}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Desktop heading */}
                  <h2 className="hidden md:block font-display text-[15px] font-bold text-[#FFFFFF] mb-3.5">
                    {col.heading}
                  </h2>

                  <ul
                    id={panelId}
                    className={`${
                      isOpen ? 'flex pb-3' : 'hidden'
                    } md:flex flex-col gap-2.5`}
                  >
                    {col.items.map((node, idx) => (
                      <li key={idx}>{node}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Middle strip */}
        <div className="border-y border-white/12 py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-[14px] font-medium text-[#F4F7FC]">
            Advises one business on its own prices. Never helps competitors coordinate prices.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[6px] border border-white/20 bg-white/5 px-3 py-1.5 text-[13px] text-[#F4F7FC] tabular-price">
            <span className="font-semibold text-[#FFC93C]">
              {storageStatus.isFallback ? 'Not saving' : 'Saved in this browser'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dataMode === 'upload' && lastUploadFilename
                ? `Data: Uploaded ${lastUploadFilename}`
                : 'Data: Sample (synthetic)'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Last updated {formatShortDateTime(lastSavedAt)}</span>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-[13px] text-[#D5DEF0]">
          <p>
            © {FOOTER_CONFIG.year} {FOOTER_CONFIG.projectName}. Hackathon project.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <p>Simulated figures assume sales volume stays the same.</p>
            <button
              type="button"
              data-action="landing-footer-back-to-top"
              onClick={scrollPageToTop}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/30 px-3 py-1.5 text-[13px] font-semibold text-[#FFFFFF] hover:border-[#FFC93C] hover:text-[#FFC93C]"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to top</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function AppFooter({
  storageStatus,
  dataMode,
  lastUploadFilename,
  lastSavedAt,
  onNavigateLegal,
  onOpenDataSources,
}: {
  storageStatus: StorageStatus;
  dataMode: DataMode;
  lastUploadFilename: string | null;
  lastSavedAt: string | null;
  onNavigateLegal: (route: LegalRoute) => void;
  onOpenDataSources: () => void;
}) {
  return (
    <footer
      role="contentinfo"
      className="border-t border-[#D5DEF0] bg-[#FFFFFF] px-4 py-4 sm:px-6 lg:px-8 text-[13px] text-[#2D3A5F]"
    >
      <div className="mx-auto max-w-[1280px] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-price">
          <span className="font-semibold text-[#101B3F]">
            {dataMode === 'upload'
              ? `Uploaded by owner${lastUploadFilename ? `: ${lastUploadFilename}` : ''}`
              : 'Sample data (synthetic)'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {storageStatus.isFallback ? 'Not saving' : 'Saved in this browser'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Last saved {formatShortDateTime(lastSavedAt)}</span>
        </div>

        <nav
          aria-label="Workspace footer links"
          className="flex flex-wrap items-center gap-4 font-semibold"
        >
          <a
            href="#/legal/privacy"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLegal('privacy');
            }}
            className="text-[#101B3F] hover:text-[#2B4FD8] hover:underline"
          >
            Privacy
          </a>
          <a
            href="#/legal/data-terms"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLegal('data-terms');
            }}
            className="text-[#101B3F] hover:text-[#2B4FD8] hover:underline"
          >
            Terms of data use
          </a>
          <a
            href="#/app/settings"
            onClick={(e) => {
              e.preventDefault();
              onOpenDataSources();
            }}
            className="text-[#101B3F] hover:text-[#2B4FD8] hover:underline"
          >
            Data sources
          </a>
          <button
            type="button"
            data-action="app-footer-back-to-top"
            onClick={scrollPageToTop}
            className="inline-flex items-center gap-1 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1 text-[12.5px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to top</span>
          </button>
        </nav>
      </div>
    </footer>
  );
}
