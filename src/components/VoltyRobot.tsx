'use client';

import React, { useEffect, useRef, useState } from 'react';

export type VoltyMood =
  | 'idle'
  | 'watching'
  | 'happy'
  | 'shy'
  | 'excited'
  | 'pressed'
  | 'success';

interface VoltyRobotProps {
  mood: VoltyMood;
  turned: boolean;
  hyped: boolean;
  pressed: boolean;
  spinning: boolean;
  done: boolean;
  bubbleText: string;
  bubbleKey: number;
  passScore: number;
  panelLabel: string;
  eyeTarget: { x: number; y: number };
  headTilt: { ry: number; rx: number };
}

/**
 * Interactive Volty robot mascot that tracks mouse movement, hides its face
 * when entering passwords, and displays password strength on the back panel.
 */
export function VoltyRobot({
  mood,
  turned,
  hyped,
  pressed,
  spinning,
  done,
  bubbleText,
  bubbleKey,
  passScore,
  panelLabel,
  eyeTarget,
  headTilt
}: VoltyRobotProps) {
  const [blink, setBlink] = useState(false);
  const robotRef = useRef<HTMLDivElement>(null);
  const head3dRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (eyesRef.current) {
      eyesRef.current.style.setProperty('--lx', `${eyeTarget.x}px`);
      eyesRef.current.style.setProperty('--ly', `${eyeTarget.y}px`);
    }
  }, [eyeTarget]);

  useEffect(() => {
    if (head3dRef.current) {
      head3dRef.current.style.setProperty('--ry', `${headTilt.ry}deg`);
      head3dRef.current.style.setProperty('--rx', `${headTilt.rx}deg`);
    }
  }, [headTilt]);

  // Blink loop with proper cleanup on unmount
  useEffect(() => {
    let outerTimer: ReturnType<typeof setTimeout>;
    let innerTimer: ReturnType<typeof setTimeout>;
    const loop = () => {
      outerTimer = setTimeout(() => {
        if (!done && !turned) {
          setBlink(true);
          innerTimer = setTimeout(() => setBlink(false), 150);
        }
        loop();
      }, 2600 + Math.random() * 2600);
    };
    loop();
    return () => {
      clearTimeout(outerTimer);
      clearTimeout(innerTimer);
    };
  }, [done, turned]);

  // Passive mouse eye tracking when not typing
  useEffect(() => {
    let rafId = 0;
    const onMove = (e: MouseEvent) => {
      const active = document.activeElement;
      if (done || (active && active.tagName === 'INPUT') || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (!robotRef.current || !eyesRef.current || !head3dRef.current) return;
        const rect = robotRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
        eyesRef.current.style.setProperty('--lx', `${dx * 7}px`);
        eyesRef.current.style.setProperty('--ly', `${dy * 6}px`);
        if (!turned) {
          head3dRef.current.style.setProperty('--ry', `${dx * 12}deg`);
          head3dRef.current.style.setProperty('--rx', `${-dy * 9}deg`);
        }
      });
    };
    document.addEventListener('mousemove', onMove);
    return () => {
      document.removeEventListener('mousemove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [done, turned]);

  return (
    <div
      ref={robotRef}
      className={`robot ${turned ? 'is-turned' : ''} ${hyped ? 'is-hyped' : ''} ${pressed ? 'is-pressed' : ''} ${spinning ? 'is-spinning' : ''}`}
      data-mood={mood}
    >
      <div key={bubbleKey} className="bubble pop" role="status" aria-live="polite">
        <span>{bubbleText}</span>
      </div>

      <div className="antenna" aria-hidden="true">
        <span className="antenna-rod" />
        <span className="antenna-tip" />
      </div>

      <div className="head3d" ref={head3dRef} aria-hidden="true">
        <div className="head">
          <span className="ear ear--l" />
          <span className="ear ear--r" />

          <div className="face face--front">
            <div className="visor">
              <div className={`eyes ${blink ? 'blink' : ''}`} ref={eyesRef}>
                <span className="eye eye--l" />
                <span className="eye eye--r" />
              </div>
              <span className="cheek cheek--l" />
              <span className="cheek cheek--r" />
              <span className="mouth" />
            </div>
          </div>

          <div className="face face--back">
            <div className="panel">
              <span className="panel-lights">
                <i />
                <i />
                <i />
              </span>
              <div className="meter" data-lvl={passScore}>
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} className={i < passScore ? 'on' : ''} />
                ))}
              </div>
              <p className="panel-label">{panelLabel}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
