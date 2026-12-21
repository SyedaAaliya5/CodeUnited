import { useRef } from 'react';

const OTP_LENGTH = 6;

export function OtpInput({ value = '', onChange, disabled = false, hasError = false }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => value[idx] || '');

  const focusIndex = (index) => {
    const target = inputsRef.current[index];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleChange = (index, rawValue) => {
    const cleaned = rawValue.replace(/\D/g, '');
    if (!cleaned) {
      const next = digits.slice();
      next[index] = '';
      onChange(next.join(''));
      return;
    }

    const next = digits.slice();
    const chars = cleaned.slice(0, OTP_LENGTH - index).split('');
    chars.forEach((char, offset) => {
      next[index + offset] = char;
    });

    onChange(next.join(''));
    const nextIndex = Math.min(index + chars.length, OTP_LENGTH - 1);
    focusIndex(nextIndex);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        const next = digits.slice();
        next[index] = '';
        onChange(next.join(''));
      } else if (index > 0) {
        focusIndex(index - 1);
      }
      event.preventDefault();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      focusIndex(index - 1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      focusIndex(index + 1);
      event.preventDefault();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(pasted.length - 1, OTP_LENGTH - 1));
  };

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3" role="group" aria-label="6-digit verification code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          aria-label={`Digit ${index + 1}`}
          className={`h-13 w-full max-w-[54px] rounded-xl border bg-surface text-center font-display text-xl font-semibold tabular-nums text-forest-900 transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${
            hasError
              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
              : 'border-border-strong focus:border-emerald-brand focus:ring-emerald-brand/25'
          }`}
        />
      ))}
    </div>
  );
}
