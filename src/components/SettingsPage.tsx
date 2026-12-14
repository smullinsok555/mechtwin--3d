import React from 'react';
import type { User } from 'firebase/auth';
import { LogIn, LogOut, RotateCcw } from 'lucide-react';
import type { UnitSystem } from '../types/automotive';

interface SettingsPageProps {
  unitSystem: UnitSystem;
  onChangeUnitSystem: (u: UnitSystem) => void;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onResetLocalWorkspace: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  unitSystem,
  onChangeUnitSystem,
  user,
  authReady,
  onSignIn,
  onSignOut,
  onResetLocalWorkspace,
}) => {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="border-b border-white/10 pb-5 space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef1f6]">
          Workshop Settings & Cloud Sync
        </h1>
        <p className="text-sm text-[#a4acb9]">
          Configure measurement units, manage cloud garage synchronization, and manage saved local workshop data.
        </p>
      </div>

      {/* Measurement Unit System */}
      <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            Torque & Fluid Specification Units
          </h2>
          <p className="text-xs text-[#a4acb9]">
            Switch all torque specifications, clearances, and fluid capacities between US Imperial and Metric.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#181c25] border border-white/15 p-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeUnitSystem('imperial')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold min-h-[38px] whitespace-nowrap ${
              unitSystem === 'imperial'
                ? 'bg-[#2f80ed] text-white'
                : 'text-[#a4acb9] hover:text-white'
            }`}
          >
            Imperial (lb-ft / qt)
          </button>
          <button
            type="button"
            onClick={() => onChangeUnitSystem('metric')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold min-h-[38px] whitespace-nowrap ${
              unitSystem === 'metric'
                ? 'bg-[#2f80ed] text-white'
                : 'text-[#a4acb9] hover:text-white'
            }`}
          >
            Metric (Nm / L)
          </button>
        </div>
      </section>

      {/* Account & Cloud Garage Sync */}
      <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            Personal Garage Cloud Sync
          </h2>
          <p className="text-xs text-[#a4acb9]">
            {!authReady
              ? 'Checking account session...'
              : user
                ? `Signed in as ${user.displayName || user.email}. Saved vehicles, checklists, and library items sync across devices.`
                : 'Currently saving locally in this browser. Sign in with Google to sync your garage and repair progress across devices.'}
          </p>
        </div>

        {authReady && (
          user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#181c25] border border-white/15 hover:border-white/30 text-xs font-semibold text-[#eef1f6] min-h-[44px] whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-xs font-semibold text-white min-h-[44px] whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In with Google</span>
            </button>
          )
        )}
      </section>

      {/* Reset Local Cache */}
      <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            Reset Browser Workshop State
          </h2>
          <p className="text-xs text-[#a4acb9]">
            Restore default launch garage vehicles and clear locally cached checklists in this browser.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetLocalWorkspace}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#181c25] border border-white/15 hover:border-amber-400/50 text-xs font-semibold text-[#d4d8e0] hover:text-white min-h-[44px] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Local Defaults</span>
        </button>
      </section>
    </div>
  );
};
