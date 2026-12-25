"use client";

import React from "react";
import Image from "next/image";

interface PartnerBrand {
  name: string;
  src: string;
}

// Universal logo list — no per-logo width/height needed.
// Every logo automatically fits the universal bounding box.
const PARTNER_BRANDS: PartnerBrand[] = [
  { name: "Elcardo Industrial", src: "/brands/elcardo_logo_mono.png" },
  { name: "AtoBD Logistics", src: "/brands/AtoBD_logo_mono.png" },
  { name: "ODL Global", src: "/brands/odl_logo_mono.png" },
  { name: "OMNI Connects", src: "/brands/omni_logo_mono.png" },
  { name: "Oven Brand", src: "/brands/oven_logo_mono.png" },
  { name: "Sadiq Digital", src: "/brands/s_logo_mono.png" },
];

// Repeat twice per half so even ultra-wide screens stay filled seamlessly
const MARQUEE_HALF = [...PARTNER_BRANDS, ...PARTNER_BRANDS];

export const TrustMarquee = () => {
  return (
    <section className="w-full relative select-none bg-[#0C0708]">
      <div
        id="trust-marquee-light"
        className="w-full rounded-t-[24px] sm:rounded-t-[32px] md:rounded-t-[40px] bg-[#F5F5F7] py-16 sm:py-20 md:py-24 relative overflow-hidden"
      >
        {/* Header */}
        <div className="max-w-7xl mx-auto px-6 md:px-12 mb-12 md:mb-16 text-center relative z-10">
          <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#9B1C22] block mb-3 font-semibold">
            Trusted Partners
          </span>
          <h2 className="text-[26px] sm:text-[32px] md:text-[38px] font-semibold tracking-tight text-[#1D1D1F] leading-tight">
            Brands that <span className="text-[#9B1C22]">build &amp; grow</span> with us
          </h2>
        </div>

        {/* Full-Width Infinite Right-to-Left Marquee */}
        <div className="relative w-full overflow-hidden py-4">
          {/* Left & Right Edge Fades */}
          <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-28 md:w-44 bg-gradient-to-r from-[#F5F5F7] via-[#F5F5F7]/85 to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-28 md:w-44 bg-gradient-to-l from-[#F5F5F7] via-[#F5F5F7]/85 to-transparent z-10 pointer-events-none" />

          <div className="animate-marquee-infinite flex items-center">
            {/* First half */}
            {MARQUEE_HALF.map((brand, idx) => (
              <LogoItem key={`track-a-${idx}`} brand={brand} />
            ))}
            {/* Identical second half for seamless -50% loop */}
            {MARQUEE_HALF.map((brand, idx) => (
              <LogoItem key={`track-b-${idx}`} brand={brand} ariaHidden />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

function LogoItem({ brand, ariaHidden = false }: { brand: PartnerBrand; ariaHidden?: boolean }) {
  return (
    <div
      aria-hidden={ariaHidden}
      className="group relative shrink-0 w-[150px] h-[52px] sm:w-[180px] sm:h-[60px] md:w-[200px] md:h-[68px] mx-8 sm:mx-12 md:mx-16 flex items-center justify-center opacity-75 hover:opacity-100 transition-opacity duration-300"
    >
      <Image
        src={brand.src}
        alt={ariaHidden ? "" : brand.name}
        fill
        sizes="(max-width: 640px) 150px, (max-width: 768px) 180px, 200px"
        className="object-contain transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}
