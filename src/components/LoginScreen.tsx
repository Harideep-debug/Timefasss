'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { UserRole } from '@/lib/types';
import './robot-login.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function LoginScreen({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  const { signUp, signIn, googleSignIn, firebaseEnabled, demoSignIn } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [showPass, setShowPass] = useState(false);

  const [mood, setMood] = useState<'idle' | 'watching' | 'happy' | 'shy' | 'excited' | 'pressed' | 'success'>('idle');
  const [turned, setTurned] = useState(false);
  const [hyped, setHyped] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [blink, setBlink] = useState(false);
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [bubbleText, setBubbleText] = useState(
    initialMode === 'signup'
      ? "Hi. I'm Volty! Let's make your campus badge."
      : "Hi. I'm Volty. I guard CaseTrace.."
  );
  const [bubbleKey, setBubbleKey] = useState(0);

  const sceneRef = useRef<HTMLDivElement>(null);
  const robotRef = useRef<HTMLDivElement>(null);
  const head3dRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const peekRef = useRef<HTMLButtonElement>(null);

  const say = (text: string) => {
    setBubbleText((prev) => {
      if (prev === text) return prev;
      setBubbleKey((k) => k + 1);
      return text;
    });
  };

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    setTurned(false);
    setMood('happy');
    say(
      nextMode === 'signup'
        ? "New recruit? Tell me your name and let's get started!"
        : "Welcome back! Ready to check your cases?"
    );
  };

  const look = (x: number, y: number) => {
    if (!eyesRef.current) return;
    eyesRef.current.style.setProperty('--lx', `${x}px`);
    eyesRef.current.style.setProperty('--ly', `${y}px`);
  };

  const tilt = (ry: number, rx: number) => {
    if (!head3dRef.current) return;
    head3dRef.current.style.setProperty('--ry', `${ry}deg`);
    head3dRef.current.style.setProperty('--rx', `${rx}deg`);
  };

  const followTyping = (val: string) => {
    const ratio = Math.min(val.length / 22, 1);
    look(-6 + 12 * ratio, 5);
    tilt(-5 + 10 * ratio, -8);
  };

  let passScore = 0;
  if (password.length >= 8) passScore++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) passScore++;
  if (/\d/.test(password)) passScore++;
  if (/[^a-zA-Z0-9]/.test(password)) passScore++;
  if (password.length > 0 && passScore === 0) passScore = 1;
  const panelLabel =
    password.length === 0
      ? 'NOT LOOKING'
      : ['NOT LOOKING', 'TOO SHORT', 'GETTING THERE', 'STRONG', 'FORT KNOX'][passScore];

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(() => {
        if (!done && !turned) {
          setBlink(true);
          setTimeout(() => setBlink(false), 150);
        }
        loop();
      }, 2600 + Math.random() * 2600);
    };
    loop();
    return () => clearTimeout(timer);
  }, [done, turned]);

  useEffect(() => {
    let raf = false;
    const onMove = (e: MouseEvent) => {
      const active = document.activeElement;
      if (done || (active && active.tagName === 'INPUT') || raf) return;
      raf = true;
      requestAnimationFrame(() => {
        raf = false;
        if (!robotRef.current) return;
        const rect = robotRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
        look(dx * 7, dy * 6);
        if (!turned) tilt(dx * 12, -dy * 9);
      });
    };
    document.addEventListener('mousemove', onMove);
    return () => document.removeEventListener('mousemove', onMove);
  }, [done, turned]);

  const launchConfetti = () => {
    const host = sceneRef.current;
    const originEl = btnRef.current;
    if (!host || !originEl) return;
    const colors = ['#ff6b4b', '#2ec4b6', '#ffc53d', '#23252d', '#fffdf8'];
    const origin = originEl.getBoundingClientRect();
    const hostRect = host.getBoundingClientRect();
    const ox = origin.left - hostRect.left + origin.width / 2;
    const oy = origin.top - hostRect.top;

    for (let i = 0; i < 65; i++) {
      const bit = document.createElement('span');
      bit.className = 'confetti';
      bit.style.background = pick(colors);
      if (Math.random() > 0.5) bit.style.borderRadius = '50%';
      host.appendChild(bit);

      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const speed = 240 + Math.random() * 360;
      const tx = Math.cos(angle) * speed;
      const ty = Math.sin(angle) * speed;

      bit
        .animate(
          [
            { transform: `translate(${ox}px, ${oy}px) rotate(0deg) scale(1)`, opacity: 1 },
            {
              transform: `translate(${ox + tx}px, ${oy + ty + 320}px) rotate(${540 * (Math.random() > 0.5 ? 1 : -1)}deg) scale(.6)`,
              opacity: 0
            }
          ],
          { duration: 1050 + Math.random() * 650, easing: 'cubic-bezier(.15,.6,.35,1)' }
        )
        .onfinish = () => bit.remove();
    }
  };

  const triggerError = (msg: string, ref: React.RefObject<HTMLInputElement>) => {
    setTimeout(() => {
      say(msg);
      setMood('watching');
    }, 220);
    setShake(false);
    requestAnimationFrame(() => setShake(true));
    setTimeout(() => setShake(false), 450);
    ref.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (done) return;

    if (mode === 'signup') {
      if (!name.trim()) return triggerError("Still don't know your name.", nameRef);
      if (!EMAIL_RE.test(email.trim())) return triggerError("That email isn't a real place.", emailRef);
      if (password.length < 4) return triggerError('Password needs at least 4 characters.', passRef);
      if (password !== confirmPassword) return triggerError('Those passwords do not match!', confirmRef);
    } else {
      if (!EMAIL_RE.test(email.trim())) return triggerError("That email isn't a real place.", emailRef);
      if (!password) return triggerError('A password would help.', passRef);
    }

    const res =
      mode === 'signup'
        ? signUp(name.trim(), email.trim(), password, role)
        : signIn(email.trim(), password, role);

    if (!res.ok && res.error) {
      return triggerError(res.error, passRef);
    }

    setDone(true);
    setTurned(false);
    setHyped(false);

    setTimeout(() => {
      setMood('success');
      say(
        mode === 'signup'
          ? `Badge minted! Welcome to CaseTrace, ${name.trim()}.`
          : `Access granted. Welcome back to CaseTrace!`
      );
      look(0, 0);
      tilt(0, 0);
      setSpinning(true);
      launchConfetti();
      setTimeout(() => {
        setSpinning(false);
        router.push('/');
      }, 900);
    }, 280);
  };

  const handleDemo = (preset: 'student' | 'officer') => {
    if (done) return;
    setDone(true);
    setTurned(false);
    setMood('success');
    say(preset === 'student' ? 'Welcome back, Aarav! Opening Caseboard...' : 'Officer Vance verified! Opening Desk...');
    setSpinning(true);
    launchConfetti();
    setTimeout(() => {
      demoSignIn(preset);
      router.push('/');
    }, 850);
  };

  return (
    <div className="scene" ref={sceneRef}>
      <div className="mb-6 flex items-center gap-2 rounded-full border-2 border-volty-ink bg-volty-shell px-4 py-1.5 text-xs font-bold shadow-ink-sm">
        <span className="h-2.5 w-2.5 rounded-full bg-volty-accent" />
        <span>CaseTrace</span>
        <span className="text-volty-muted font-medium">· Campus Lost &amp; Found AI</span>
      </div>

      <main className="stage">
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

        <form className={`robot-card ${shake ? 'shake' : ''}`} onSubmit={handleSubmit} noValidate>
          <span className="hand hand--l" aria-hidden="true" />
          <span className="hand hand--r" aria-hidden="true" />

          {/* Mode Toggle: Sign In vs Create Account */}
          <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border-2 border-volty-ink bg-volty-paper p-1" role="tablist" aria-label="Authentication Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                mode === 'signin'
                  ? 'border-2 border-volty-ink bg-volty-yellow text-volty-ink shadow-ink-sm'
                  : 'text-volty-muted hover:text-volty-ink'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                mode === 'signup'
                  ? 'border-2 border-volty-ink bg-volty-teal text-volty-ink shadow-ink-sm'
                  : 'text-volty-muted hover:text-volty-ink'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="robot-title">
            {mode === 'signup' ? "New friend! Let's get you a badge." : 'Beep boop. Who goes there?'}
          </h1>

          {mode === 'signup' && (
            <label className="robot-field">
              <svg className="robot-field-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-3.9 0-8 2-8 5v1.5h16V19c0-3-4.1-5-8-5Z" />
              </svg>
              <input
                ref={nameRef}
                type="text"
                value={name}
                placeholder="Your full name"
                aria-label="Your full name"
                onFocus={() => {
                  setTurned(false);
                  setMood('watching');
                  say(pick(['A new student! State your name.', "Typing detected. Go on, I'm watching."]));
                  followTyping(name);
                }}
                onChange={(e) => {
                  setName(e.target.value);
                  followTyping(e.target.value);
                  const v = e.target.value.trim();
                  if (v.length >= 2) say(`${v}. Solid name. Ready for your badge.`);
                  else if (v.length === 0) say("Deleted. I've already forgotten it. Mostly.");
                }}
              />
            </label>
          )}

          <label className="robot-field">
            <svg className="robot-field-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm8 7.3L4.4 7h15.2L12 12.3ZM4 9.2V17h16V9.2l-8 5.3-8-5.3Z" />
            </svg>
            <input
              ref={emailRef}
              type="email"
              value={email}
              placeholder="Your campus email"
              aria-label="Your campus email"
              onFocus={() => {
                setTurned(false);
                setMood('watching');
                say("Email next. I don't do spam — I don't even have an inbox.");
                followTyping(email);
              }}
              onChange={(e) => {
                setEmail(e.target.value);
                followTyping(e.target.value);
                if (EMAIL_RE.test(e.target.value.trim())) {
                  setMood('happy');
                  say(pick(['Now that is a proper email. Respect.', 'Valid address detected. Quietly delighted.']));
                } else {
                  setMood('watching');
                  if (e.target.value.includes('@')) say('Close. My sensors say: not yet.');
                }
              }}
            />
          </label>

          <label className="robot-field">
            <svg className="robot-field-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 0 1 6 0v3H9Zm3 4a2 2 0 0 1 1 3.7V19h-2v-1.3a2 2 0 0 1 1-3.7Z" />
            </svg>
            <input
              ref={passRef}
              type={showPass ? 'text' : 'password'}
              value={password}
              placeholder={mode === 'signup' ? 'Create secret password' : 'Super secret password'}
              aria-label="Password"
              onFocus={() => {
                setMood('shy');
                setTurned(true);
                look(0, 0);
                tilt(0, 0);
                say('A secret? Say no more. *turns around*');
              }}
              onBlur={(e) => {
                if (e.relatedTarget === peekRef.current || e.relatedTarget === confirmRef.current) return;
                setTurned(false);
              }}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              ref={peekRef}
              className="peek"
              type="button"
              aria-label={showPass ? 'Hide password' : 'Show password'}
              aria-pressed={showPass}
              onClick={() => {
                const next = !showPass;
                setShowPass(next);
                if (next) say("Revealing it? Good thing I'm facing the wall.");
                passRef.current?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5c-5 0-9.3 3.1-11 7.5C2.7 16.9 7 20 12 20s9.3-3.1 11-7.5C21.3 8.1 17 5 12 5Zm0 12.5a5 5 0 1 1 5-5 5 5 0 0 1-5 5Zm0-8a3 3 0 1 0 3 3 3 3 0 0 0-3-3Z" />
              </svg>
            </button>
          </label>

          {mode === 'signup' && (
            <label className="robot-field">
              <svg className="robot-field-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 0 1 6 0v3H9Zm-1 7.2 2.4 2.4 5.2-5.2-1.4-1.4-3.8 3.8-1-1-1.4 1.4Z" />
              </svg>
              <input
                ref={confirmRef}
                type={showPass ? 'text' : 'password'}
                value={confirmPassword}
                placeholder="Confirm password"
                aria-label="Confirm password"
                onFocus={() => {
                  setMood('shy');
                  setTurned(true);
                  say('Double-checking the secret! Still not peeking.');
                }}
                onBlur={(e) => {
                  if (e.relatedTarget === passRef.current || e.relatedTarget === peekRef.current) return;
                  setTurned(false);
                }}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (e.target.value && e.target.value === password) {
                    say('Passwords match! Sensors locked in.');
                  }
                }}
              />
            </label>
          )}

          {/* Compact Role Toggle */}
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`rounded-lg border-2 py-1.5 text-xs font-bold transition ${
                role === 'student'
                  ? 'border-volty-ink bg-volty-yellow text-volty-ink'
                  : 'border-volty-ink/25 bg-volty-field text-volty-muted hover:text-volty-ink'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setRole('officer')}
              className={`rounded-lg border-2 py-1.5 text-xs font-bold transition ${
                role === 'officer'
                  ? 'border-volty-ink bg-volty-teal text-volty-ink'
                  : 'border-volty-ink/25 bg-volty-field text-volty-muted hover:text-volty-ink'
              }`}
            >
              Desk Officer
            </button>
          </div>

          <button
            ref={btnRef}
            className={`robot-btn ${done ? 'is-success' : ''}`}
            type="submit"
            onMouseEnter={() => {
              if (done) return;
              setHyped(true);
              setTurned(false);
              setMood('excited');
              say(pick(['Ooh. Do it. Press it.', 'This is my favorite part.']));
            }}
            onMouseLeave={() => {
              if (done) return;
              setHyped(false);
              setMood('idle');
              say('The button misses you already.');
            }}
            onPointerDown={() => {
              setPressed(true);
              setMood('pressed');
              say(pick(["Ahh. That's the stuff.", 'Mmm. Satisfying.', 'Beep. Do that again.']));
            }}
            onPointerUp={() => setTimeout(() => setPressed(false), 300)}
          >
            <span className="btn-bolt" aria-hidden="true">⚡</span>
            <span>
              {done
                ? 'ACCESS GRANTED ✓'
                : mode === 'signup'
                ? 'CREATE ACCOUNT'
                : 'LOG ME IN'}
            </span>
          </button>

          <div className="mt-3 text-center text-xs font-semibold text-volty-muted">
            {mode === 'signin' ? (
              <>
                New to CaseTrace?{' '}
                <Link
                  href="/signup"
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode('signup');
                  }}
                  className="font-extrabold text-volty-ink underline decoration-volty-accent decoration-2"
                >
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link
                  href="/#login-section"
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode('signin');
                  }}
                  className="font-extrabold text-volty-ink underline decoration-volty-teal decoration-2"
                >
                  Sign in here
                </Link>
              </>
            )}
          </div>

          <span className="foot foot--l" aria-hidden="true" />
          <span className="foot foot--r" aria-hidden="true" />
        </form>

        {/* 1-Click Instant Demo & Google Sign-In Pills */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
          {firebaseEnabled && (
            <button
              type="button"
              onClick={async () => {
                setGoogleError(null);
                const res = await googleSignIn(role);
                if (!res.ok && res.error) {
                  setGoogleError(res.error);
                  say('Google Sign-In hit a snag — check the message below!');
                } else if (res.ok) {
                  router.push('/');
                }
              }}
              className="volty-btn rounded-xl bg-volty-shell px-3.5 py-2 text-xs font-bold text-volty-ink hover:bg-volty-paper"
            >
              G Continue with Google
            </button>
          )}
          <button
            type="button"
            onClick={() => handleDemo('student')}
            className="volty-btn rounded-xl bg-volty-shell px-3.5 py-2 text-xs font-bold text-volty-ink hover:bg-volty-yellow"
          >
            ⚡ Instant Demo: Student (Aarav)
          </button>
          <button
            type="button"
            onClick={() => handleDemo('officer')}
            className="volty-btn rounded-xl bg-volty-shell px-3.5 py-2 text-xs font-bold text-volty-ink hover:bg-volty-teal"
          >
            🛡️ Instant Demo: Desk Officer
          </button>
        </div>
        {googleError && (
          <div
            role="alert"
            className="mt-3 max-w-md rounded-xl border-2 border-volty-ink bg-volty-accent/15 px-3.5 py-2 text-center text-xs font-bold text-volty-ink"
          >
            Google Sign-In Error: {googleError}
          </div>
        )}
      </main>
    </div>
  );
}
