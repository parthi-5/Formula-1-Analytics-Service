import { ReactNode } from 'react';

interface FilterBarProps {
  id?: string;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children: ReactNode;
}

export function FilterBar({
  id,
  title,
  subtitle,
  eyebrow,
  children,
}: FilterBarProps) {
  return (
    <section
      aria-labelledby={id}
      className="bg-surface border border-border-subtle rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
    >
      <div>
        {eyebrow ? (
          <span className="font-mono text-mono-sm text-status-positive uppercase block mb-1">
            {eyebrow}
          </span>
        ) : null}
        <h1 id={id} className="font-headline text-headline-lg text-text-primary">
          {title}
        </h1>
        {subtitle ? (
          <p className="font-body text-body-md text-text-secondary mt-1">
            {subtitle}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {children}
      </div>
    </section>
  );
}
