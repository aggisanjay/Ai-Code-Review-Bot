import Link from 'next/link';
import { BookOpen, GitPullRequest, GitBranch, FileSearch, ShieldCheck } from 'lucide-react';
import styles from './hero.module.css';

const features = [
  { href: '#pillars', title: 'Pull request reviews', text: 'Check changes across five engineering disciplines.', icon: GitBranch },
  { href: '#qna', title: 'Codebase Q&A', text: 'Trace answers back to the file and line.', icon: FileSearch },
  { href: '#safety', title: 'Write approvals', text: 'Inspect a suggested patch before it lands.', icon: ShieldCheck },
];

// The artwork is local, resolution independent and visible before hydration.
function BranchStack() {
  return (
    <svg className={styles.art} viewBox="0 0 640 534" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="rf-mesh" width="36" height="20" patternUnits="userSpaceOnUse">
          <path d="M0 0 36 20M0 20 36 0" stroke="#77fdd1" strokeOpacity=".16" strokeWidth=".7" />
        </pattern>
        <linearGradient id="rf-edge" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#46776a" /><stop offset=".22" stopColor="#0d3e39" />
          <stop offset=".47" stopColor="#207c66" /><stop offset=".51" stopColor="#82ffd2" />
          <stop offset=".56" stopColor="#18584c" /><stop offset="1" stopColor="#092b2a" />
        </linearGradient>
        <linearGradient id="rf-panel" x1="0" y1="0" x2=".88" y2="1">
          <stop stopColor="#0f2a29"/><stop offset=".52" stopColor="#09211f" /><stop offset="1" stopColor="#166454"/>
        </linearGradient>
        <linearGradient id="rf-cap" x1=".12" y1="0" x2=".86" y2="1">
          <stop stopColor="#bdfce5"/><stop offset=".38" stopColor="#38e6a6"/><stop offset=".92" stopColor="#0baa7d"/>
        </linearGradient>
        <linearGradient id="rf-lines" x2="1" y2="1">
          <stop stopColor="#328375" stopOpacity="0"/><stop offset=".45" stopColor="#65eac3"/><stop offset="1" stopColor="#328375" stopOpacity=".05"/>
        </linearGradient>
        <radialGradient id="rf-light"><stop stopColor="#26e9a7" stopOpacity=".45"/><stop offset="1" stopColor="#0b856b" stopOpacity="0"/></radialGradient>
        <filter id="rf-glow" x="-35%" y="-65%" width="170%" height="230%"><feGaussianBlur stdDeviation="6" /></filter>
        <path id="rf-plate" d="M130 155 Q107 142 130 129 L294 38 Q320 24 346 38 L510 129 Q533 142 510 155 L346 246 Q320 260 294 246Z"/>
        <path id="rf-wall" d="M118.5 142 Q119 149 130 155 L294 246 Q320 260 346 246 L510 155 Q522 148 521.5 142 V161 Q521 170 510 175 L346 266 Q320 280 294 266 L130 175 Q118 168 118.5 161Z"/>
        <g id="rf-layer">
          <use href="#rf-wall" fill="url(#rf-edge)" stroke="#62fad0" strokeOpacity=".46"/>
          <use href="#rf-plate" fill="url(#rf-panel)" stroke="#61ebbf" strokeWidth="1.6"/>
          <use href="#rf-plate" fill="url(#rf-mesh)" />
          <path d="M138 151 300 241 Q320 252 340 241 L502 151" stroke="#55fabf" strokeWidth="2.8" filter="url(#rf-glow)" fill="none" />
          <g fill="#83ffd8">{[0,1,2].map(i => <circle key={i} cx={457+i*10} cy={194-i*5.5} r="2.4"/>)}</g>
        </g>
      </defs>
      <ellipse cx="320" cy="300" rx="319" ry="228" fill="url(#rf-light)" opacity=".57" />
      <g stroke="url(#rf-lines)" strokeWidth="1.25" fill="none">
        <path d="M2 318 110 258V186L250 106M45 420 162 355 296 430 444 348 610 441M310 332 558 194V131L633 89M352 344 484 271H554L640 224M481 369 577 316 637 350M16 114 109 166 203 114 201 74 124 31"/>
        <path strokeDasharray="3 5" d="M24 399 150 329H252L393 407V490M70 84 217 166M380 120 542 30M600 372 472 444 522 473M142 447 246 391"/>
      </g>
      <g fill="#80ffd7" stroke="#175847" strokeWidth="4">
        <circle cx="110" cy="258" r="5"/><circle cx="558" cy="131" r="5"/><circle cx="577" cy="316" r="5"/><circle cx="162" cy="355" r="5"/>
      </g>
      <g transform="translate(0 184)"><use href="#rf-layer" /></g>
      <g transform="translate(0 116)"><use href="#rf-layer" /></g>
      <g className={styles.float}>
        <ellipse cx="320" cy="228" rx="207" ry="112" fill="url(#rf-light)"/>
        <g transform="translate(0 36)">
          <use href="#rf-wall" fill="url(#rf-edge)" stroke="#99ffe4"/>
          <use href="#rf-plate" fill="url(#rf-cap)" stroke="#cbffee" strokeWidth="2"/>
          <use href="#rf-plate" fill="url(#rf-mesh)" opacity=".55"/>
          <g transform="matrix(.96 .535 -.96 .535 320 143)" fill="none" stroke="#07382e" strokeWidth="15" strokeLinecap="round">
            <path d="M-43 -38V37M-43 37C-43 -10 44 23 44 -36"/>
            <g fill="#66f4c0"><circle cx="-43" cy="-54" r="16"/><circle cx="-43" cy="54" r="16"/><circle cx="44" cy="-52" r="16"/></g>
          </g>
        </g>
      </g>
    </svg>
  );
}

export function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.stage}>
        <div className={styles.copy}>
          <p className={styles.label}><GitPullRequest size={17} /> AI code review for GitHub</p>
          <h1>Review code<br /><span>in context.</span></h1>
          <p className={styles.body}>See what changed, why it matters and which lines need a second look. ReviewFlow brings repository context into every pull request.</p>
          <div className={styles.actions}>
            <Link href="/signup">Get started</Link>
            <Link href="/docs"><BookOpen size={18} /> Read the docs</Link>
          </div>
        </div>
        <BranchStack />
      </div>
      <div className={styles.features}>
        {features.map(({ title, text, icon: Icon, href }) => (
          <a key={title} href={href}>
            <Icon size={23} strokeWidth={1.7} />
            <div><h2>{title}</h2><p>{text}</p></div>
          </a>
        ))}
      </div>
    </section>
  );
}
