export function computePasswordStrength(password: string): { score: number; label: string } {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  if (password.length > 0 && score === 0) score = 1;
  const label =
    password.length === 0
      ? 'NOT LOOKING'
      : ['NOT LOOKING', 'TOO SHORT', 'GETTING THERE', 'STRONG', 'FORT KNOX'][score];
  return { score, label };
}

export function launchConfetti(host: HTMLElement | null, originEl: HTMLElement | null): void {
  if (
    !host ||
    !originEl ||
    (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  ) {
    return;
  }
  const colors = ['#ff6b4b', '#2ec4b6', '#ffc53d', '#23252d', '#fffdf8'];
  const origin = originEl.getBoundingClientRect();
  const hostRect = host.getBoundingClientRect();
  const ox = origin.left - hostRect.left + origin.width / 2;
  const oy = origin.top - hostRect.top;

  for (let i = 0; i < 36; i++) {
    const bit = document.createElement('span');
    bit.className = 'confetti';
    bit.style.background = colors[Math.floor(Math.random() * colors.length)];
    if (i % 2 === 0) bit.style.borderRadius = '50%';
    host.appendChild(bit);

    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const speed = 220 + Math.random() * 320;
    bit
      .animate(
        [
          { transform: `translate(${ox}px, ${oy}px) rotate(0deg) scale(1)`, opacity: 1 },
          {
            transform: `translate(${ox + Math.cos(angle) * speed}px, ${oy + Math.sin(angle) * speed + 300}px) rotate(${480 * (i % 2 ? 1 : -1)}deg) scale(.6)`,
            opacity: 0
          }
        ],
        { duration: 950 + Math.random() * 500, easing: 'cubic-bezier(.15,.6,.35,1)' }
      )
      .onfinish = () => bit.remove();
  }
}
