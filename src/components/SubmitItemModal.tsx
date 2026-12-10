'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Sparkles, Scan, Camera, ShieldAlert } from 'lucide-react';
import { CampusZone, ItemCategory } from '@/lib/types';
import { JUDGE_PRESETS } from '@/lib/seedData';
import { ITEM_ILLUSTRATIONS } from '@/lib/illustrations';
import { EvidenceScanBeam } from './MotionWidgets';

interface SubmitItemModalProps {
  open: boolean;
  defaultType: 'lost' | 'found';
  onClose: () => void;
  onSubmit: (payload: {
    type: 'lost' | 'found';
    title: string;
    category: ItemCategory;
    zone: CampusZone;
    description: string;
    timestamp: string;
    imageUrl: string;
  }) => Promise<void>;
}

const CATEGORIES: ItemCategory[] = [
  'Audio',
  'Electronics',
  'Books & Notes',
  'ID & Cards',
  'Accessories',
  'Keys'
];

const ZONES: CampusZone[] = [
  'Central Library',
  'Innovation Lab',
  'Student Union',
  'Main Cafeteria',
  'Sports Complex',
  'Block-C Auditorium'
];

export function SubmitItemModal({
  open,
  defaultType,
  onClose,
  onSubmit
}: SubmitItemModalProps) {
  const [type, setType] = useState<'lost' | 'found'>(defaultType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Audio');
  const [zone, setZone] = useState<CampusZone>('Central Library');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(ITEM_ILLUSTRATIONS.sonyEarbuds);
  const [scanning, setScanning] = useState(false);
  const dialogRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setType(defaultType);
  }, [defaultType, open]);

  React.useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;

    const focusTimer = setTimeout(() => {
      const firstInput = dialog?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      firstInput?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialog) {
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const applyPreset = (idx: number) => {
    const p = JUDGE_PRESETS[idx];
    if (!p) return;
    setType(p.type);
    setTitle(p.title);
    setCategory(p.category);
    setZone(p.zone);
    setDescription(p.description);
    setImageUrl(p.imageUrl);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setScanning(true);
    await onSubmit({
      type,
      title: title.trim(),
      category,
      zone,
      description: description.trim(),
      timestamp: new Date().toISOString(),
      imageUrl
    });
    setScanning(false);
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-volty-ink/50 p-4 backdrop-blur-sm"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="volty-card w-full max-w-xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b-2 border-volty-ink bg-volty-shell px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Scan className="h-4 w-4 text-volty-accent" aria-hidden="true" />
                <h3 id="submit-modal-title" className="text-base font-extrabold text-volty-ink">
                  {type === 'lost' ? 'Report Lost Item' : 'Submit Found Evidence'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="rounded-lg border-2 border-transparent p-1 text-volty-ink hover:border-volty-ink hover:bg-volty-paper"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b-2 border-volty-ink bg-volty-yellow/25 px-5 py-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-volty-ink">
                <Sparkles className="h-3.5 w-3.5 text-volty-accent" />
                1-Click Judge Presets (Instant Volty AI Scan)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {JUDGE_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(idx)}
                    className="rounded-lg border-2 border-volty-ink bg-volty-shell px-2.5 py-1 text-[11px] font-bold text-volty-ink transition hover:bg-volty-yellow"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-2 rounded-xl border-2 border-volty-ink bg-volty-paper p-1">
                <button
                  type="button"
                  onClick={() => setType('lost')}
                  className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                    type === 'lost'
                      ? 'border-2 border-volty-ink bg-volty-yellow text-volty-ink shadow-ink-sm'
                      : 'text-volty-muted hover:text-volty-ink'
                  }`}
                >
                  Lost Report
                </button>
                <button
                  type="button"
                  onClick={() => setType('found')}
                  className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                    type === 'found'
                      ? 'border-2 border-volty-ink bg-volty-teal text-volty-ink shadow-ink-sm'
                      : 'text-volty-muted hover:text-volty-ink'
                  }`}
                >
                  Found Evidence
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <div className="relative h-36 overflow-hidden rounded-xl border-2 border-volty-ink bg-volty-ink">
                    <img src={imageUrl} alt="Preview" className="h-full w-full object-cover" />
                    <EvidenceScanBeam active={scanning} />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <label className="volty-btn flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-volty-shell px-2.5 py-1.5 text-[11px] font-bold text-volty-ink">
                      <Upload className="h-3.5 w-3.5 text-volty-accent" aria-hidden="true" />
                      Upload
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>
                    <label className="volty-btn flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-volty-yellow px-2.5 py-1.5 text-[11px] font-bold text-volty-ink">
                      <Camera className="h-3.5 w-3.5 text-volty-ink" aria-hidden="true" />
                      Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {type === 'found' && (
                    <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-volty-ink/30 bg-volty-paper px-2 py-1 text-[10px] font-bold text-volty-muted">
                      <ShieldAlert className="h-3 w-3 shrink-0 text-volty-accent" aria-hidden="true" />
                      <span>
                        {category === 'ID & Cards' ||
                        /id|card|wallet|phone|license/i.test(`${title} ${description}`)
                          ? 'Auto-Blur Shield: ON (sensitive item)'
                          : 'Privacy Shield protects found photos'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-3 sm:col-span-7">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-volty-ink">Item Title</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Matte Black Sony Earbuds"
                      className="w-full rounded-xl border-2 border-volty-ink/30 bg-volty-field px-3 py-2 text-xs font-semibold text-volty-ink outline-none focus:border-volty-ink"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-volty-ink">Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as ItemCategory)}
                        className="w-full rounded-xl border-2 border-volty-ink/30 bg-volty-field px-2.5 py-2 text-xs font-semibold text-volty-ink outline-none focus:border-volty-ink"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-volty-ink">Campus Zone</label>
                      <select
                        value={zone}
                        onChange={(e) => setZone(e.target.value as CampusZone)}
                        className="w-full rounded-xl border-2 border-volty-ink/30 bg-volty-field px-2.5 py-2 text-xs font-semibold text-volty-ink outline-none focus:border-volty-ink"
                      >
                        {ZONES.map((z) => (
                          <option key={z} value={z}>{z}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-volty-ink">Distinguishing Clues</label>
                    <textarea
                      required
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Stickers, scratches, course notes, exact location..."
                      className="w-full rounded-xl border-2 border-volty-ink/30 bg-volty-field px-3 py-2 text-xs font-semibold text-volty-ink outline-none focus:border-volty-ink"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t-2 border-volty-ink/15 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border-2 border-volty-ink bg-volty-shell px-4 py-2 text-xs font-bold text-volty-ink hover:bg-volty-paper"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scanning}
                  className="volty-btn flex items-center gap-1.5 rounded-xl bg-volty-accent px-4 py-2 text-xs font-extrabold text-white hover:bg-volty-accentDeep disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {scanning ? 'Volty Scanning...' : 'Run Vision Scan & Match'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
