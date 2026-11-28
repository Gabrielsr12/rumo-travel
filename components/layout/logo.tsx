import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={cn("size-8", className)} aria-hidden>
      <rect width="512" height="512" rx="116" fill="#16181D" />
      <g transform="translate(256 256) scale(1.08) translate(-264 -262)">
        <path d="M138 384 C 170 300, 240 290, 262 336 S 330 392, 356 318" fill="none" stroke="#EC542D" strokeWidth="40" strokeLinecap="round" strokeDasharray="0.1 66" />
        <circle cx="138" cy="384" r="34" fill="#F7F5F0" />
        <path d="M356 300 C 326 262, 284 232, 284 184 A 72 72 0 1 1 428 184 C 428 232, 386 262, 356 300 Z" fill="#EC542D" />
        <circle cx="356" cy="184" r="27" fill="#16181D" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-display text-xl font-extrabold tracking-tight", className)} aria-label="Rumo — início">
      <LogoMark />
      Rumo
    </Link>
  );
}
