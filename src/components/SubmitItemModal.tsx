'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Sparkles, Scan } from 'lucide-react';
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="obsidian-card relative w-full max-w-xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-[#09090d] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Scan className="h-4 w-4 text-[#78b8f9]" aria-hidden="true" />
                <h3 id="submit-modal-title" className="font-display text-base font-bold text-white">
                  {type === 'lost' ? 'Report Lost Item' : 'Submit Found Evidence'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="rounded-lg p-1 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-white/10 bg-[#5667ff]/10 px-5 py-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#78b8f9]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                1-Click Demo Presets (Instant Gemini Vision Scan)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {JUDGE_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(idx)}
                    className="rounded-lg border border-white/15 bg-[#121215] px-2.5 py-1 text-[11px] font-semibold text-gray-200 transition hover:border-[#78b8f9]/60 hover:text-white"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#09090d] p-1">
                <button
                  type="button"
                  onClick={() => setType('lost')}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    type === 'lost'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Lost Report
                </button>
                <button
                  type="button"
                  onClick={() => setType('found')}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    type === 'found'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Found Evidence
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <div className="relative h-36 overflow-hidden rounded-xl border border-white/12 bg-[#09090d]">
                    <img src={imageUrl} alt="Preview" className="h-full w-full object-cover" />
                    <EvidenceScanBeam active={scanning} />
                  </div>
                  <label className="obsidian-btn-secondary mt-2.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-200">
                    <Upload className="h-3.5 w-3.5 text-[#78b8f9]" aria-hidden="true" />
                    Upload Photo
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  </label>
                </div>

                <div className="space-y-3 sm:col-span-7">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Item Title</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Matte Black Sony Earbuds"
                      className="w-full rounded-xl border border-white/15 bg-[#09090d] px-3 py-2 text-xs font-medium text-white outline-none focus:border-[#78b8f9]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-300">Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as ItemCategory)}
                        className="w-full rounded-xl border border-white/15 bg-[#09090d] px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-[#78b8f9]"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-300">Campus Zone</label>
                      <select
                        value={zone}
                        onChange={(e) => setZone(e.target.value as CampusZone)}
                        className="w-full rounded-xl border border-white/15 bg-[#09090d] px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-[#78b8f9]"
                      >
                        {ZONES.map((z) => (
                          <option key={z} value={z}>{z}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-300">Distinguishing Clues</label>
                    <textarea
                      required
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Stickers, scratches, course notes, exact location..."
                      className="w-full rounded-xl border border-white/15 bg-[#09090d] px-3 py-2 text-xs font-medium text-white outline-none focus:border-[#78b8f9]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="obsidian-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scanning}
                  className="obsidian-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {scanning ? 'Scanning Clues...' : 'Run Vision Scan & Match'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
