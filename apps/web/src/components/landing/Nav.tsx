'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import styles from './nav.module.css';

const links = [['Reviews', '/#pillars'], ['Codebase Q&A', '/#qna'], ['Safety', '/#safety'], ['Pricing', '/#pricing'], ['Docs', '/docs']];

export function Nav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [open]);

  return (
    <header className={styles.header}>
      <nav aria-label="Primary">
        <Logo />
        <div id="product-nav" className={styles.links} data-open={open}>
          {links.map(([name, href]) => <Link key={name} href={href} onClick={() => setOpen(false)}>{name}</Link>)}
          <Link href="/login" className={styles.mobileLogin}>Sign in</Link>
        </div>
        <div className={styles.account}>
          <Link href="/login" className={styles.login}>Sign in</Link>
          <Link href="/signup" className={styles.signup}>Get started</Link>
          <button ref={toggle} type="button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open}
            aria-controls="product-nav" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </nav>
    </header>
  );
}
