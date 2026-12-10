import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function HeroSection() {
  const [imgSrc, setImgSrc] = useState('/images/hero-godavari-combined-hd.jpg?v=hd');

  return (
    <section className="relative h-[calc(100vh-4.5rem)] min-h-[440px] w-full overflow-hidden bg-indigo-950">
      <img
        src={imgSrc}
        onError={() => {
          if (imgSrc !== '/images/hero-godavari.jpg') {
            setImgSrc('/images/hero-godavari.jpg');
          }
        }}
        alt="Godavari Pushkaralu at Rajahmundry showing the iconic Godavari Arch Bridge, illuminated floating Harathi, diyas, and pilgrims on the ghat steps"
        className="h-full w-full object-cover object-center"
      />

      {/* Soft Periwinkle Blue -> Lavender -> Pastel Pink left-corner tint */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#3b82f6]/35 via-[#c084fc]/10 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#f472b6]/30 via-transparent to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-indigo-950/50 to-transparent"
        aria-hidden="true"
      />

      {/* Subtle Decorative Status Pill */}
      <div
        className="pointer-events-none absolute right-5 top-5 hidden rounded-full border border-pink-200/50 bg-indigo-950/45 px-4 py-1.5 text-xs font-semibold text-pink-100 backdrop-blur-md md:inline-flex md:items-center md:gap-2"
        aria-hidden="true"
      >
        <ShieldCheck className="h-3.5 w-3.5 text-pink-300" />
        <span>Godavari Pushkaralu 2027 • Demo Preview</span>
      </div>
    </section>
  );
}
