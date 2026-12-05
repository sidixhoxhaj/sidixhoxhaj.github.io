import { useState } from 'react';

interface Slide {
  src: string;
  srcset?: string;
  width: number;
  height: number;
  alt: string;
}

interface Props {
  slides: Slide[];
  label: string;
  roleDescription: string;
  previousLabel: string;
  nextLabel: string;
  /** "Go to image {n}" */
  goToLabel: string;
  /** "Image {n} of {total}" */
  slideLabel: string;
}

export default function Slider({
  slides,
  label,
  roleDescription,
  previousLabel,
  nextLabel,
  goToLabel,
  slideLabel,
}: Props) {
  const [index, setIndex] = useState(0);
  const total = slides.length;
  const go = (next: number) => {
    setIndex((next + total) % total);
  };
  const current = slides[index];
  if (!current) return null;

  return (
    <section aria-label={label} aria-roledescription={roleDescription} className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-card bg-card-border">
        <img
          src={current.src}
          srcSet={current.srcset}
          sizes="(min-width: 75rem) 70rem, 100vw"
          width={current.width}
          height={current.height}
          alt={current.alt}
          className="aspect-video w-full object-cover"
          loading={index === 0 ? 'eager' : 'lazy'}
        />
        <p aria-live="polite" className="sr-only">
          {slideLabel.replace('{n}', String(index + 1)).replace('{total}', String(total))}
        </p>
        {total > 1 && (
          <>
            <button
              type="button"
              aria-label={previousLabel}
              onClick={() => {
                go(index - 1);
              }}
              className="absolute left-5 top-1/2 size-12 -translate-y-1/2 cursor-pointer rounded-full bg-bg text-lg text-ink"
            >
              ←
            </button>
            <button
              type="button"
              aria-label={nextLabel}
              onClick={() => {
                go(index + 1);
              }}
              className="absolute right-5 top-1/2 size-12 -translate-y-1/2 cursor-pointer rounded-full bg-bg text-lg text-ink"
            >
              →
            </button>
          </>
        )}
      </div>
      {total > 1 && (
        <div className="flex justify-center gap-1">
          {slides.map((slide, n) => (
            <button
              key={slide.src}
              type="button"
              aria-label={goToLabel.replace('{n}', String(n + 1))}
              aria-current={n === index ? 'true' : undefined}
              onClick={() => {
                go(n);
              }}
              className="group flex size-7 cursor-pointer items-center justify-center"
            >
              <span className="block h-2 w-2 rounded-pill bg-rule group-aria-[current]:w-6 group-aria-[current]:bg-ink" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
