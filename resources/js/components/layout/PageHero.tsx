import type { ReactNode } from 'react';

/** Navy band that opens every store page: title and a short description. */
export function PageHero({
  title,
  text,
  large = false,
  children,
}: {
  title: string;
  text?: string;
  large?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className={`page-hero${large ? ' is-large' : ''}`}>
      <div className="container">
        <h1>{title}</h1>
        {text && <p className="page-hero-text">{text}</p>}
        {children}
      </div>
    </section>
  );
}

/** Content band below the hero; `soft` alternates the light grey background. */
export function PageSection({
  id,
  title,
  soft = false,
  action,
  children,
}: {
  id?: string;
  title?: string;
  soft?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`page-section${soft ? ' is-soft' : ''}`}>
      <div className="container">
        {(title || action) && (
          <div className="page-section-head">
            {title && <h2>{title}</h2>}
            {action}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
