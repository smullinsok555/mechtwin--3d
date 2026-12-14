import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppPageId } from '../types/automotive';

interface TopNavProps {
  activePage: AppPageId;
  onNavigate: (page: AppPageId) => void;
}

const PRIMARY_LINKS: { id: AppPageId; label: string }[] = [
  { id: 'explorer', label: '3D Explorer' },
  { id: 'catalog', label: 'Parts' },
  { id: 'repair', label: 'Repairs' },
  { id: 'diagnostics', label: 'Diagnostics' },
  { id: 'library', label: 'Library' },
];

export const TopNav: React.FC<TopNavProps> = ({ activePage, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleGo = (page: AppPageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0b0d11] border-b border-white/10">
      {/* Strictly 3-Zone Top Bar Contract separated by gap-8 */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleGo('home')}
          className="font-display text-lg font-bold tracking-tight text-[#eef1f6] hover:text-white whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
        >
          MechTwin 3D
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#a4acb9]"
        >
          {PRIMARY_LINKS.map((link) => {
            const active = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleGo(link.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                  active
                    ? 'text-[#eef1f6] border-[#2f80ed]'
                    : 'text-[#a4acb9] border-transparent hover:text-[#eef1f6] hover:border-white/25'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (Desktop) + Mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleGo('garage')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 min-h-[38px] transition-colors focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
              activePage === 'garage'
                ? 'bg-[#38bdf8] text-[#0b0d11]'
                : 'bg-[#2f80ed] hover:bg-[#2563eb] text-white'
            }`}
          >
            My Garage
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg bg-[#12151c] border border-white/10 text-[#d4d8e0] min-h-[44px] min-w-[44px]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Mobile Drawer (only rendered when toggled open, never bloated sticky height) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden bg-[#12151c] border-t border-white/10 px-4 py-3 grid grid-cols-2 gap-2"
        >
          {(
            [
              { id: 'home', label: 'Home' },
              { id: 'garage', label: 'My Garage' },
              { id: 'explorer', label: '3D Explorer' },
              { id: 'catalog', label: 'Parts Catalog' },
              { id: 'repair', label: 'Repair Center' },
              { id: 'diagnostics', label: 'Diagnostics' },
              { id: 'library', label: 'Saved Library' },
              { id: 'settings', label: 'Settings' },
            ] as { id: AppPageId; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleGo(item.id)}
              className={`px-3 py-2.5 rounded-lg text-left text-sm font-medium min-h-[44px] transition-colors ${
                activePage === item.id
                  ? 'bg-[#2f80ed] text-white'
                  : 'bg-[#181c25] text-[#d4d8e0] hover:bg-[#1f2430]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};
