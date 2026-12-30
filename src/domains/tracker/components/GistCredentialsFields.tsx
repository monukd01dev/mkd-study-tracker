/**
 * Credential inputs and token storage vault toggle for BYOK Private GitHub Gist sync.
 */

import { Eye, EyeOff, KeyRound } from 'lucide-react';
import type { TokenStorageMode } from '../sync/types';

interface GistCredentialsFieldsProps {
  readonly gistInput: string;
  readonly fileNameInput: string;
  readonly relayInput: string;
  readonly tokenInput: string;
  readonly showToken: boolean;
  readonly tokenStorageMode: TokenStorageMode;
  readonly onGistChange: (val: string) => void;
  readonly onFileNameChange: (val: string) => void;
  readonly onRelayChange: (val: string) => void;
  readonly onTokenChange: (val: string) => void;
  readonly onToggleShowToken: () => void;
  readonly onBlurPersist: () => void;
  readonly onSetTokenMode: (mode: TokenStorageMode) => void;
}

export function GistCredentialsFields({
  gistInput, fileNameInput, relayInput, tokenInput, showToken, tokenStorageMode,
  onGistChange, onFileNameChange, onRelayChange, onTokenChange, onToggleShowToken, onBlurPersist, onSetTokenMode,
}: GistCredentialsFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="gist-id-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Gist ID</label>
          <input id="gist-id-input" value={gistInput} onChange={(e) => onGistChange(e.target.value)} onBlur={onBlurPersist} placeholder="e.g., a1b2c3d4e5f6..." className="input code text-xs" />
        </div>
        <div>
          <label htmlFor="gist-file-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Filename (Optional)</label>
          <input id="gist-file-input" value={fileNameInput} onChange={(e) => onFileNameChange(e.target.value)} onBlur={onBlurPersist} placeholder="Auto / kd-tracker.json" className="input code text-xs" />
        </div>
        <div>
          <label htmlFor="gist-pat-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">GitHub PAT</label>
          <div className="relative flex items-center">
            <input
              id="gist-pat-input" type={showToken ? 'text' : 'password'} value={tokenInput}
              onChange={(e) => onTokenChange(e.target.value)} onBlur={onBlurPersist}
              placeholder="github_pat_... or ghp_..." autoComplete="off" className="input code pr-9 text-xs"
            />
            <button type="button" onClick={onToggleShowToken} aria-label={showToken ? 'Hide token' : 'Show token'} className="absolute right-2 cursor-pointer rounded p-1 opacity-75 hover:opacity-100">
              {showToken ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="gist-relay-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Relay URL (Optional — bypasses browser PATCH CORS)</label>
        <input id="gist-relay-input" type="url" value={relayInput} onChange={(e) => onRelayChange(e.target.value)} onBlur={onBlurPersist} placeholder="https://your-relay.example/push (leave empty for direct PATCH)" className="input code text-xs" />
      </div>

      <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--oled-border)' }}>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <KeyRound className="accent-gold h-3.5 w-3.5" aria-hidden="true" />Token Storage Mode
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => onSetTokenMode('session')} aria-pressed={tokenStorageMode === 'session'} className={`justify-start text-left text-xs ${tokenStorageMode === 'session' ? 'button' : 'button button--ghost'}`}>
            Session Only (Default — clears on tab close)
          </button>
          <button type="button" onClick={() => onSetTokenMode('device')} aria-pressed={tokenStorageMode === 'device'} className={`justify-start text-left text-xs ${tokenStorageMode === 'device' ? 'button' : 'button button--ghost'}`}>
            Remember on This Device (Opt-in)
          </button>
        </div>
        <p className="pt-1 text-[11px] text-shy">Manual sync only — automatic pull on app open is disabled to protect local work.</p>
      </div>
    </>
  );
}
