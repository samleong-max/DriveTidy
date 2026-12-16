import type { FileCategory } from '../types';

interface FileTypeIconProps {
  category: FileCategory;
  className?: string;
}

export function FileTypeIcon({ category, className = 'w-5 h-5 shrink-0' }: FileTypeIconProps) {
  if (category === 'sheets') {
    return (
      <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="#0F9D58" />
        <path d="M14 2v6h6" fill="#87CEAC" />
        <path d="M8 13h8v1.5H8V13zm0 3h8v1.5H8V16zm3-5.5h2v7h-2v-7z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (category === 'slides') {
    return (
      <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="#F4B400" />
        <path d="M14 2v6h6" fill="#FDE293" />
        <rect x="7.5" y="11" width="9" height="6.5" rx="0.75" fill="#FFFFFF" />
      </svg>
    );
  }

  if (category === 'docs') {
    return (
      <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="#4285F4" />
        <path d="M14 2v6h6" fill="#A1C2FA" />
        <path d="M8 12h8v1.5H8V12zm0 3h8v1.5H8V15zm0 3h5v1.5H8V18z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (category === 'pdf') {
    return (
      <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="#D93025" />
        <path d="M14 2v6h6" fill="#F6AEA9" />
        <path d="M7.5 16v-4h1.8c.9 0 1.4.45 1.4 1.2s-.5 1.2-1.4 1.2H8.6V16H7.5zm1.1-2.5h.6c.35 0 .55-.15.55-.4s-.2-.4-.55-.4h-.6v.8zm3.1 2.5v-4h1.4c1.25 0 2 .75 2 2s-.75 2-2 2h-1.4zm1.1-1h.3c.65 0 1-.4 1-1s-.35-1-.95-1h-.35v2z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (category === 'image') {
    return (
      <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="#1A73E8" />
        <path d="M14 2v6h6" fill="#AECBFA" />
        <path d="M7.5 17l2.5-3.2 2 2.4 2.5-3.4 2.5 4.2h-9.5z" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="#5F6368" />
      <path d="M14 2v6h6" fill="#BDC1C6" />
      <path d="M8 13h8v1.5H8V13zm0 3h6v1.5H8V16z" fill="#FFFFFF" />
    </svg>
  );
}
