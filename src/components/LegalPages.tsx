import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppRoute, DataMode, LegalRoute } from '../engine';
import { StorageStatus } from '../db';
import { AppFooter } from './SiteFooter';

function LegalHeader({
  onBack,
  onNavigateLanding,
  onNavigateApp,
}: {
  onBack: () => void;
  onNavigateLanding: () => void;
  onNavigateApp: (route: AppRoute) => void;
}) {
  return (
    <header className="border-b border-[#D5DEF0] bg-[#FFFFFF]">
      <div className="mx-auto max-w-[960px] px-4 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-action="legal-back"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13.5px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLanding();
            }}
            className="font-display text-[18px] font-extrabold text-[#101B3F]"
          >
            <span>Price </span>
            <span className="text-[#2B4FD8]">Pulse</span>
          </a>
        </div>

        <a
          href="#/app/overview"
          onClick={(e) => {
            e.preventDefault();
            onNavigateApp('overview');
          }}
          className="rounded-[6px] bg-[#2B4FD8] px-3.5 py-1.5 text-[13.5px] font-semibold text-white hover:bg-[#2240B5]"
        >
          Open app
        </a>
      </div>
    </header>
  );
}

export function LegalPageView({
  legalRoute,
  onBack,
  onNavigateLanding,
  onNavigateApp,
  onNavigateLegal,
  onOpenDataSources,
  storageStatus,
  dataMode,
  lastUploadFilename,
  lastSavedAt,
}: {
  legalRoute: LegalRoute;
  onBack: () => void;
  onNavigateLanding: () => void;
  onNavigateApp: (route: AppRoute) => void;
  onNavigateLegal: (route: LegalRoute) => void;
  onOpenDataSources: () => void;
  storageStatus: StorageStatus;
  dataMode: DataMode;
  lastUploadFilename: string | null;
  lastSavedAt: string | null;
}) {
  const isPrivacy = legalRoute === 'privacy';

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-[#101B3F] flex flex-col">
      <LegalHeader
        onBack={onBack}
        onNavigateLanding={onNavigateLanding}
        onNavigateApp={onNavigateApp}
      />

      <main className="flex-1 mx-auto w-full max-w-[960px] px-4 py-10 sm:px-6 sm:py-14">
        <article className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-10 space-y-6">
          {isPrivacy ? (
            <>
              <div className="space-y-2 border-b border-[#D5DEF0] pb-5">
                <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
                  Privacy notice
                </h1>
                <p className="text-[14px] text-[#3D4A6B]">
                  Plain-language summary of how Price Pulse handles store data.
                </p>
              </div>

              <div className="max-w-[70ch] space-y-4 text-[16px] leading-[1.65] text-[#2D3A5F]">
                <p>
                  <strong className="text-[#101B3F]">No personal data collection:</strong>{' '}
                  Price Pulse does not collect personal data. There are no user accounts, no cookies, no analytics trackers, and no third-party tracking scripts.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Everything stays on your device:</strong>{' '}
                  When you upload a product catalogue CSV, your file is read locally inside your browser. Only parsed product rows (product names, pack sizes, costs, prices, stock, and sales counts) are stored in this browser&apos;s local database. Your data never leaves your device.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Font loading notice:</strong>{' '}
                  To display text, this page loads fonts from Google Fonts, which can see your IP address and browser details as with any web request. Price Pulse sends no product, profile or uploaded data anywhere.
                </p>
                <p lang="hi">
                  <strong className="text-[#101B3F]">फ़ॉन्ट लोड सूचना:</strong>{' '}
                  टेक्स्ट दिखाने के लिए यह पेज Google Fonts से फ़ॉन्ट लोड करता है, जो किसी भी वेब अनुरोध की तरह आपका IP पता और ब्राउज़र विवरण देख सकता है। Price Pulse कोई भी उत्पाद, प्रोफ़ाइल या अपलोड किया गया डेटा कहीं नहीं भेजता।
                </p>
                <p>
                  <strong className="text-[#101B3F]">Personal columns are stripped:</strong>{' '}
                  Price Pulse ignores any CSV column whose name contains words such as customer, phone, mobile, email, address, GSTIN, PAN, or Aadhaar. Those values and raw CSV text are never stored.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Export or delete at any time:</strong>{' '}
                  Visit{' '}
                  <a
                    href="#/app/settings"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenDataSources();
                    }}
                    className="font-semibold text-[#2B4FD8] underline"
                  >
                    Data and storage in Settings
                  </a>{' '}
                  to download a JSON backup, export all CSV reports, reset to sample data, or permanently delete all stored records.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Local storage limitation:</strong>{' '}
                  Data is saved only in this browser on this device. Clearing browser storage or opening a different browser starts a fresh workspace unless you restore from a downloaded backup.
                </p>
              </div>

              <div className="border-t border-[#D5DEF0] pt-5 flex flex-wrap items-center justify-between gap-3 text-[14px]">
                <a
                  href="#/legal/data-terms"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateLegal('data-terms');
                  }}
                  className="font-semibold text-[#2B4FD8] hover:underline"
                >
                  Read Terms of data use →
                </a>
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateLanding();
                  }}
                  className="font-semibold text-[#101B3F] hover:text-[#2B4FD8] hover:underline"
                >
                  Return to home page
                </a>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2 border-b border-[#D5DEF0] pb-5">
                <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
                  Terms of data use
                </h1>
                <p className="text-[14px] text-[#3D4A6B]">
                  Source standards, transparency rules, and simulation limits.
                </p>
              </div>

              <div className="max-w-[70ch] space-y-4 text-[16px] leading-[1.65] text-[#2D3A5F]">
                <p>
                  <strong className="text-[#101B3F]">Allowed data sources:</strong>{' '}
                  Price Pulse supports synthetic demo data, open datasets with a licence allowing our use, official APIs within their terms, public pages only where robots.txt and site terms permit polite automated access, and product data uploaded by the store owner.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Never allowed:</strong>{' '}
                  Price Pulse never allows scraping behind logins or paywalls, bypassing rate limits, solving CAPTCHAs or bot protection, ignoring robots.txt or site terms, or collecting personal data.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Font requests:</strong>{' '}
                  To display text, this page loads fonts from Google Fonts, which can see your IP address and browser details as with any web request. Price Pulse sends no product, profile or uploaded data anywhere.
                </p>
                <p lang="hi">
                  <strong className="text-[#101B3F]">फ़ॉन्ट अनुरोध:</strong>{' '}
                  टेक्स्ट दिखाने के लिए यह पेज Google Fonts से फ़ॉन्ट लोड करता है, जो किसी भी वेब अनुरोध की तरह आपका IP पता और ब्राउज़र विवरण देख सकता है। Price Pulse कोई भी उत्पाद, प्रोफ़ाइल या अपलोड किया गया डेटा कहीं नहीं भेजता।
                </p>
                <p>
                  <strong className="text-[#101B3F]">Source and date traceability:</strong>{' '}
                  Every market price displayed in medians must carry a source and a date. Listings missing either field are excluded automatically. Prices older than the staleness limit are marked as old data and trigger a cautious hold recommendation.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Rule-based estimates only:</strong>{' '}
                  Demo market figures are synthetic. Recommendations come from transparent arithmetic rules and owner-configured margin floors; simulated projections assume constant volume and are not guarantees of future sales or profit.
                </p>
                <p>
                  <strong className="text-[#101B3F]">Independent pricing advice:</strong>{' '}
                  Price Pulse advises one business on its own prices using its own costs and margin floor. It never helps competitors coordinate or fix prices.
                </p>
              </div>

              <div className="border-t border-[#D5DEF0] pt-5 flex flex-wrap items-center justify-between gap-3 text-[14px]">
                <a
                  href="#/legal/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateLegal('privacy');
                  }}
                  className="font-semibold text-[#2B4FD8] hover:underline"
                >
                  Read Privacy notice →
                </a>
                <a
                  href="#/app/settings"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenDataSources();
                  }}
                  className="font-semibold text-[#101B3F] hover:text-[#2B4FD8] hover:underline"
                >
                  Open Data sources register
                </a>
              </div>
            </>
          )}
        </article>
      </main>

      <AppFooter
        storageStatus={storageStatus}
        dataMode={dataMode}
        lastUploadFilename={lastUploadFilename}
        lastSavedAt={lastSavedAt}
        onNavigateLegal={onNavigateLegal}
        onOpenDataSources={onOpenDataSources}
      />
    </div>
  );
}
