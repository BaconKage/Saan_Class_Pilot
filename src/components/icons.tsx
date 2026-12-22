import type { CSSProperties, ReactNode } from "react";

/**
 * ClassPilot's own icon set: drawn on a 24px grid with 1.75px rounded strokes,
 * so every icon in the product shares one visual language.
 */
const D: Record<string, ReactNode> = {
  /* ---------- interface ---------- */
  "arrow-right": <path d="M5 12h14M13 6l6 6-6 6" />,
  "arrow-left": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "arrow-up-right": <path d="M7 17 17 7M8.5 7H17v8.5" />,
  "chevron-left": <path d="m14.5 6-6 6 6 6" />,
  "chevron-right": <path d="m9.5 6 6 6-6 6" />,
  "chevron-down": <path d="m6 9.5 6 6 6-6" />,
  "chevron-up": <path d="m6 14.5 6-6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  play: <path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2A.8.8 0 0 0 8 5.8z" fill="currentColor" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  reset: <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" />,
  edit: <path d="M4 20h4.2L19.3 8.9a2.9 2.9 0 0 0-4.2-4.2L4 15.8V20zM13.6 6.2l4.2 4.2" />,
  trash: <path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l.9 12.1A1 1 0 0 0 8.4 20h7.2a1 1 0 0 0 1-.9L17.5 7M9.5 7V4.5h5V7" />,
  print: <path d="M7 9V3.5h10V9M7 17H4.5v-7.5h15V17H17M7 14h10v6.5H7z" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15H9" />
    </>
  ),
  upload: <path d="M12 15.5V4M7 8.5 12 4l5 4.5M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15" />,
  camera: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.6-2.3h5.8L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <circle cx="12" cy="13" r="3.4" />
    </>
  ),
  file: <path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5zM13.5 3.5v5h5M9 13h6M9 16.5h4" />,
  "file-pdf": <path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5zM13.5 3.5v5h5M8.5 17v-4h1.3a1.2 1.2 0 0 1 0 2.4H8.5M12.5 13v4h.8a1.6 1.6 0 0 0 1.6-1.6v-.8a1.6 1.6 0 0 0-1.6-1.6zM16.5 13h-1v4M15.5 15h.9" />,
  "file-slides": (
    <>
      <path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5zM13.5 3.5v5h5" />
      <rect x="8.5" y="12" width="7" height="5" rx=".8" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m20.5 15.5-4.8-4.6-9 8.6" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  marker: <path d="m15 4.5 4.5 4.5M4 20l1.2-4.8L15.9 4.5a1.4 1.4 0 0 1 2 0l1.6 1.6a1.4 1.4 0 0 1 0 2L8.8 18.8z" />,
  eraser: <path d="M8.5 20h11M5.3 15.7l8.9-8.9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L13 18H8.2zM10 11l5 5" />,
  reveal: <path d="M10 6.5h10M10 12h10M10 17.5h5.5M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth="2.6" />,
  contrast: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" />
    </>
  ),
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.3" />
      <path d="M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5M16 4.9a3.2 3.2 0 0 1 0 6.2M18 14.7c1.6.6 2.7 2.4 3 4.8" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
    </>
  ),
  logout: <path d="M10 4.5H5.5v15H10M15 8l4 4-4 4M19 12H9" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  library: <path d="M5 4.5v15M9 4.5v15M13 4.5v15M16.2 5.3l3.6 14" />,
  share: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M7 12H5.5v8h13v-8H17" />,
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 9.5v4l2.6 1.6M9.5 3h5M19 6l1.3-1.3" />
    </>
  ),
  chat: <path d="M5.5 4.5h13a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H11l-4.5 3.5V17h-1a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z" />,
  school: <path d="m2.5 9.5 9.5-5 9.5 5-9.5 5zM6.5 11.6v4.6c1.6 1.4 3.4 2.1 5.5 2.1s3.9-.7 5.5-2.1v-4.6M21.5 9.5V15" />,
  home: <path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5.5h4V20" />,
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  lesson: <path d="M3.5 4.5h17M5 4.5v9.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4.5M12 15v3M8.5 20.5 12 18l3.5 2.5M8.5 11.5l2.5-2.5 2 2 2.5-2.5" />,
  quiz: (
    <>
      <rect x="4" y="4" width="6.8" height="6.8" rx="1.6" />
      <rect x="13.2" y="4" width="6.8" height="6.8" rx="1.6" />
      <rect x="4" y="13.2" width="6.8" height="6.8" rx="1.6" />
      <path d="m14.2 16.8 1.9 1.9 3.6-3.8" />
    </>
  ),
  recap: <path d="M6.5 3.5h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-11zM6.5 3.5v17M4 7.5h2.5M4 12h2.5M4 16.5h2.5M10.5 8.5h5.5M10.5 12h5.5M10.5 15.5h3.5" />,
  paper: <path d="M6 3.5h12a1 1 0 0 1 1 1v16H5v-16a1 1 0 0 1 1-1zM8 8h.01M10.5 8H16M8 12h.01M10.5 12H16M8 16h.01M10.5 16h3.5M9.5 3.5v1.5h5V3.5" />,
  download: <path d="M12 4v11.5M7 11l5 4.5 5-4.5M4.5 16v2.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V16" />,
  progress: <path d="M4 4v14.5a1.5 1.5 0 0 0 1.5 1.5H20M8 15.5l3.5-4 3 2.5L19.5 8M15.8 7.7h3.9v3.9" />,
  trophy: <path d="M8 4h8v5.5a4 4 0 0 1-8 0zM8 6H5.5a3 3 0 0 0 3 4M16 6h2.5a3 3 0 0 1-3 4M12 13.5V17M9 20.5h6M10 17h4v3.5h-4z" />,
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 19.5h.01M20 14h.01" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.8h.01" />
    </>
  ),
  alert: <path d="M12 4.5 2.8 19.5h18.4zM12 10v4.5M12 17h.01" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  pulse: <path d="M3 12h4l2.5-6 5 12 2.5-6h4" />,
  pin: <path d="M12 21v-6M8.5 3.5h7l-1 5.5 3 3v2.5h-11V12l3-3z" />,

  /* ---------- subjects (slide icons) ---------- */
  atom: (
    <>
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="9" ry="3.7" />
      <ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(120 12 12)" />
    </>
  ),
  flask: <path d="M9 3.5h6M10 3.5v6L4.9 18a1.9 1.9 0 0 0 1.6 2.9h11a1.9 1.9 0 0 0 1.6-2.9L14 9.5v-6M7.2 15h9.6" />,
  microscope: <path d="M5 20.5h14M8.5 20.5c0-3.6 2.4-6 6-6.3M10.5 3.5h3.5v8.5h-3.5zM12.2 12v2.6M17 14.4a5 5 0 0 1-2 6.1M9.5 3.5h5.5" />,
  dna: <path d="M7 3c0 5.5 10 6.5 10 12 0 2.4-.9 4.3-2.1 6M17 3c0 5.5-10 6.5-10 12 0 2.4.9 4.3 2.1 6M8.6 7h6.8M8.6 17.2h6.8M10 12.1h4" />,
  leaf: <path d="M6 18.5C3.6 11 8.5 4.5 20 4c-.4 11.6-7 16.4-14 14.5zM6 18.5l7.5-7.5" />,
  sprout: <path d="M12 21v-8.5M12 12.5C12 8.6 9.3 6.5 5 6.5c0 3.9 2.8 6 7 6zM12 14.5c0-4.3 2.8-7 7-7 0 4.2-2.8 7-7 7zM8 21h8" />,
  tree: <path d="M12 21v-5M9 21h6M12 16a5.2 5.2 0 0 0 4.7-7.6A4.6 4.6 0 0 0 8.2 6a5.1 5.1 0 0 0-1 9.1A5.4 5.4 0 0 0 12 16z" />,
  drop: <path d="M12 3.5s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.5 12 3.5 12 3.5zM9 15.2a3.1 3.1 0 0 0 3 2.8" />,
  cloud: <path d="M7.2 18.5h10a4.2 4.2 0 0 0 .7-8.3A6 6 0 0 0 6.4 11a3.8 3.8 0 0 0 .8 7.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5" />
    </>
  ),
  wave: <path d="M2.5 9c1.6-2 3.2-2 4.8 0s3.2 2 4.8 0 3.2-2 4.8 0 3.2 2 4.6 0M2.5 15c1.6-2 3.2-2 4.8 0s3.2 2 4.8 0 3.2-2 4.8 0 3.2 2 4.6 0" />,
  flame: <path d="M12 21a6 6 0 0 0 6-6c0-4.2-3.1-6.3-4.2-10.5C12.3 6.4 11.6 8 11.8 9.9 10.6 9 9.7 8 9.3 6.6 7.2 8.6 6 11.6 6 15a6 6 0 0 0 6 6zM12 21a2.6 2.6 0 0 1-2.6-2.6c0-1.8 1.4-2.6 2.1-4.4 1.6 1.2 3.1 2.4 3.1 4.4A2.6 2.6 0 0 1 12 21z" />,
  thermometer: <path d="M14 14.6V5.2a2 2 0 0 0-4 0v9.4a4 4 0 1 0 4 0zM12 10v7.5M16.5 6h2M16.5 9.5h2" />,
  bolt: <path d="M13 3 5 13.5h6.2L10.5 21l8-10.5h-6.2z" />,
  magnet: <path d="M5.5 4h4.2v8.2a2.3 2.3 0 0 0 4.6 0V4h4.2v8.2a6.5 6.5 0 0 1-13 0zM5.5 8.2h4.2M14.3 8.2h4.2" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M10.3 3.5h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.6v-1.9L4.2 8.9l1.7-2.9 2.3.8 1.6-.9z" />
    </>
  ),
  planet: (
    <>
      <circle cx="12" cy="12" r="5.2" />
      <path d="M17.6 8.6c2.6-1.3 4.3-1.5 4.8-.8.9 1.5-3.4 5.5-9.6 9-6.2 3.4-11.8 5-12.7 3.4-.4-.7.6-2.1 2.6-3.8" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M3.2 12h17.6M12 3.2c2.4 2.5 3.7 5.4 3.7 8.8s-1.3 6.3-3.7 8.8M12 3.2C9.6 5.7 8.3 8.6 8.3 12s1.3 6.3 3.7 8.8" />
    </>
  ),
  map: <path d="m3.5 6.5 5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="m15.6 8.4-2.2 5-5 2.2 2.2-5z" />
    </>
  ),
  mountain: <path d="M2.5 19.5 9 8.5l4 6.5 2.2-3.4 6.3 7.9zM7.4 11.2 9 12.4l1.6-1.2" />,
  landmark: <path d="M3.5 20.5h17M4.5 10h15M12 3.5l8 5H4zM6.5 10v7.5M10 10v7.5M14 10v7.5M17.5 10v7.5M4.5 17.5h15" />,
  scroll: <path d="M8 4.5h10.5a2 2 0 0 1 0 4H8M8 4.5a2 2 0 0 0-2 2V18a2 2 0 0 1-2 2M4 20h11.5a2 2 0 0 0 2-2V8.5M9.5 12.5h5M9.5 15.5h3.5" />,
  flag: <path d="M5.5 21V4M5.5 4.5h12l-2.2 4.2 2.2 4.3h-12" />,
  people: (
    <>
      <circle cx="8.5" cy="8.5" r="3" />
      <circle cx="16.5" cy="9.5" r="2.5" />
      <path d="M3 19c.7-3 2.8-4.6 5.5-4.6S13.3 16 14 19M15 14.6c2.6-.3 5 1.2 5.8 4.4" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20zM7 12h2.3l1.3-2.3 2 4.5 1.3-2.2H17" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M9 7.5h6M9 10.3h6M10.6 7.5c2.1 0 3.1 1 3.1 2.8s-1.6 2.8-4 2.8l4.3 4.4" />
    </>
  ),
  chart: <path d="M4 20.5h16M7 16.5v-5M12 16.5V7M17 16.5V10" />,
  percent: (
    <>
      <path d="M18.5 5.5l-13 13" />
      <circle cx="7.5" cy="7.5" r="2.5" />
      <circle cx="16.5" cy="16.5" r="2.5" />
    </>
  ),
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.2" />
      <path d="M8.5 7.2h7M8.5 11.2h.01M12 11.2h.01M15.5 11.2h.01M8.5 14.6h.01M12 14.6h.01M15.5 14.6h.01M8.5 18h.01M12 18h3.5" strokeWidth="2.2" />
    </>
  ),
  sigma: <path d="M17.5 5.5h-11l6 6.5-6 6.5h11" />,
  triangle: <path d="M4.5 19.5V5l14.5 14.5zM4.5 15h4.5v4.5" />,
  ruler: <path d="M3.5 16.5 16.5 3.5l4 4-13 13zM7.2 12.8l1.8 1.8M10 10l1.2 1.2M12.8 7.2l1.8 1.8" />,
  book: <path d="M12 6.6C10 5.1 7.5 4.5 4 4.5V18c3.5 0 6 .6 8 2 2-1.4 4.5-2 8-2V4.5c-3.5 0-6 .6-8 2.1zM12 6.6V20" />,
  pencil: <path d="M4 20h4.2L19.3 8.9a2.9 2.9 0 0 0-4.2-4.2L4 15.8V20zM13.6 6.2l4.2 4.2" />,
  language: <path d="M4 5.5h9M8.5 3.5v2M6 5.5c.9 3.8 3.3 6.8 6.8 8.3M11 5.5c-.9 4-3.4 7.3-7 8.8M12.5 20.5l4-9 4 9M13.8 17.5h5.4" />,
  music: (
    <>
      <path d="M9 17.5V5.2l11-2v12.3M9 9.2l11-2" />
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="17.5" cy="15.5" r="2.5" />
    </>
  ),
  palette: <path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1 .8-1.7 1.8-1.7h2.1a4.3 4.3 0 0 0 4.3-4.3c0-4.2-4-7.4-9-7.4zM7.5 12h.01M9.5 8h.01M14.5 8h.01" />,
  bulb: <path d="M9.2 17.5h5.6M10 21h4M12 3a6.2 6.2 0 0 0-3.7 11.2c.7.5 1 1.3 1 2.1v1.2h5.4v-1.2c0-.8.3-1.6 1-2.1A6.2 6.2 0 0 0 12 3z" />,
  question: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M9.5 9.4a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.9-1.1 1.6v.5M12 16.9h.01" />
    </>
  ),
  cycle: <path d="M19.8 12.8a8 8 0 0 1-14 4.4M4.2 11.2a8 8 0 0 1 14-4.4M18.5 3.3v3.9h-3.9M5.5 20.7v-3.9h3.9" />,
  steps: <path d="M3.5 20h4.5v-4.5h4.5V11h4.5V6.5h3.5M16 3.5l4.5 3-4.5 3" />,
  layers: <path d="M12 3.5 20.5 8 12 12.5 3.5 8zM3.5 12 12 16.5 20.5 12M3.5 16 12 20.5 20.5 16" />,
  scale: <path d="M12 4v16M8 20h8M5 7.5h14M12 4l-7 3.5M12 4l7 3.5M5 7.5 2.5 13.5a2.5 2.5 0 0 0 5 0zM19 7.5l-2.5 6a2.5 2.5 0 0 0 5 0z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 7.2V12l3.2 2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <circle cx="12" cy="12" r="5.2" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </>
  ),
  star: <path d="m12 3.6 2.6 5.3 5.8.9-4.2 4.1 1 5.8L12 17l-5.2 2.7 1-5.8-4.2-4.1 5.8-.9z" />,
  hand: <path d="M8 13.2V5.6a1.6 1.6 0 0 1 3.2 0v5.6M11.2 10.6V4.4a1.6 1.6 0 0 1 3.2 0v6.2M14.4 10.8V6.2a1.6 1.6 0 0 1 3.2 0v7.6a7.4 7.4 0 0 1-7.4 7.4h-.6a6.4 6.4 0 0 1-5.1-2.6l-3-4.1a1.6 1.6 0 0 1 2.4-2.1L8 14.6" />,
  checklist: <path d="M10.5 6.5h10M10.5 12h10M10.5 17.5h10M3.5 6.5 5 8l2.8-3M3.5 12 5 13.5l2.8-3M3.5 17.5 5 19l2.8-3" />,
  key: (
    <>
      <circle cx="8" cy="15.5" r="4.2" />
      <path d="m11 12.5 8.5-8.5M16.5 7l2.8 2.8M14.2 9.3l2 2" />
    </>
  ),
};

export type IconName = keyof typeof D | string;

export function Icon({
  name, size = 20, className, style, strokeWidth = 1.75, title,
}: { name: IconName; size?: number | string; className?: string; style?: CSSProperties; strokeWidth?: number; title?: string }) {
  const body = D[name] ?? D.bulb;
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" className={`icon ${className ?? ""}`} style={style}
      aria-hidden={title ? undefined : true} role={title ? "img" : undefined}
    >
      {title && <title>{title}</title>}
      {body}
    </svg>
  );
}

/** The ClassPilot mark: an interactive panel with a flight path rising across it. */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden>
      <rect x="1.5" y="4" width="29" height="20" rx="5.5" fill="currentColor" />
      <path d="M7.5 19.2c3.2-.2 6.4-1.6 9.3-4.3 1.9-1.8 3.4-3.6 4.6-5.6" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" />
      <path d="m18.4 8.6 4.3-.9-.6 4.4" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="7.6" cy="19.2" r="1.7" fill="#fff" />
      <rect x="10.5" y="26.2" width="11" height="2.4" rx="1.2" fill="currentColor" opacity=".55" />
    </svg>
  );
}

/** WhatsApp's own mark (Simple Icons, CC0). */
export function WhatsAppLogo({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

/** A podium medal (1st, 2nd, 3rd). */
export function Medal({ place, size = 30 }: { place: number; size?: number }) {
  const c = place === 1 ? ["#E9B949", "#B7862A"] : place === 2 ? ["#C9CED6", "#8E96A3"] : ["#D9A07A", "#A1663F"];
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-label={`Place ${place}`} role="img">
      <path d="M10 2h5l3 9h-5zM22 2h-5l-3 9h5z" fill={c[1]} opacity=".85" />
      <circle cx="16" cy="20" r="9.5" fill={c[0]} stroke={c[1]} strokeWidth="1.5" />
      <text x="16" y="24.2" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="inherit">{place}</text>
    </svg>
  );
}
