const paths = {
  overview: (
    <path d="M3.5 8.5 10 3.5l6.5 5v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1Z" strokeLinejoin="round" />
  ),
  accounts: (
    <>
      <circle cx="8" cy="7.5" r="2.6" />
      <path
        d="M3.5 16c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2M13.5 6.2a2.3 2.3 0 0 1 0 4.4"
        strokeLinecap="round"
      />
    </>
  ),
  roles: (
    <path
      d="M10 3 16 5.5v4.2c0 3.4-2.4 6.2-6 7.3-3.6-1.1-6-3.9-6-7.3V5.5Z"
      strokeLinejoin="round"
    />
  ),
  curriculum: (
    <>
      <path d="M4 15.5V5a1.5 1.5 0 0 1 1.5-1.5H15a1 1 0 0 1 1 1v9.5" strokeLinejoin="round" />
      <path d="M5.5 14.5H16v2H5.5a1.5 1.5 0 0 1 0-3" strokeLinejoin="round" />
    </>
  ),
  content: (
    <>
      <path d="M4 4.5h5a2 2 0 0 1 2 2v9a1.6 1.6 0 0 0-1.6-1.6H4Z" strokeLinejoin="round" />
      <path d="M16 4.5h-5a2 2 0 0 0-2 2v9a1.6 1.6 0 0 1 1.6-1.6H16Z" strokeLinejoin="round" />
    </>
  ),
  releases: (
    <>
      <path d="M10 3.5 16.5 7v6L10 16.5 3.5 13V7Z" strokeLinejoin="round" />
      <path d="M3.5 7 10 10.5 16.5 7M10 10.5v6" />
    </>
  ),
  requests: (
    <>
      <path d="M4 6.5h9M11 4l2.5 2.5L11 9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 13.5H7M9 11l-2.5 2.5L9 16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  leads: (
    <>
      <path d="M3.5 5.5h13v9h-13Z" strokeLinejoin="round" />
      <path d="m3.5 6 6.5 4.5L16.5 6" />
    </>
  ),
  schools: (
    <>
      <path d="M4 16.5v-9L10 4l6 3.5v9" strokeLinejoin="round" />
      <path d="M8 16.5v-4h4v4" />
    </>
  ),
  settings: (
    <>
      <circle cx="10" cy="10" r="2.5" />
      <path
        d="M10 3v2M10 15v2M3 10h2M15 10h2M5 5l1.5 1.5M13.5 13.5 15 15M15 5l-1.5 1.5M6.5 13.5 5 15"
        strokeLinecap="round"
      />
    </>
  ),
  webhooks: (
    <path
      d="M7.5 8.5 5 11a3 3 0 0 0 4.2 4.2l1.3-1.3M12.5 11.5 15 9a3 3 0 0 0-4.2-4.2L9.5 6.1"
      strokeLinecap="round"
    />
  ),
  deliveries: <path d="m3.5 10.5 13-6-5 13-2-5Z" strokeLinejoin="round" />,
  sitePages: (
    <>
      <path d="M5.5 3.5h9v13h-9Z" strokeLinejoin="round" />
      <path d="M7.5 7h5M7.5 10h5M7.5 13h3" />
    </>
  ),
  drive: (
    <path
      d="M3 6.5A1.5 1.5 0 0 1 4.5 5h3.2l1.6 1.8h6.2A1.5 1.5 0 0 1 17 8.3v6.2a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5Z"
      strokeLinejoin="round"
    />
  ),
  collapse: (
    <>
      <path d="M11.5 5 6.5 10l5 5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 5.5v9" strokeLinecap="round" />
    </>
  ),
  sidebar: <path d="M3.5 4.5h13v11h-13zM8 4.5v11" strokeLinejoin="round" />,
  expand: (
    <>
      <path d="M8.5 5 13.5 10l-5 5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 5.5v9" strokeLinecap="round" />
    </>
  ),
  alert: (
    <>
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 6.5v4.2M10 13.6v.2" strokeLinecap="round" />
    </>
  ),
  view: (
    <>
      <path d="M1.8 10S4.9 4.8 10 4.8 18.2 10 18.2 10 15.1 15.2 10 15.2 1.8 10 1.8 10Z" />
      <circle cx="10" cy="10" r="2.4" />
    </>
  ),
  info: (
    <>
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 9.3v4.2M10 6.4v.2" strokeLinecap="round" />
    </>
  ),
  chevronDown: <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />,
  chevronLeft: <path d="M12 5 7 10l5 5" strokeLinecap="round" strokeLinejoin="round" />,
  chevronRight: <path d="m8 5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />,
  plus: <path d="M10 4.5v11M4.5 10h11" strokeLinecap="round" />,
  check: <path d="m4.5 10.5 3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />,
  maximize: (
    <path
      d="M11.5 4.5h4v4M8.5 15.5h-4v-4M15.5 4.5l-5 5M4.5 15.5l5-5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  minimize: (
    <path
      d="M14.5 9.5h-4v-4M5.5 10.5h4v4M10.5 9.5l5-5M9.5 10.5l-5 5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  grip: (
    <>
      <circle cx="7.5" cy="5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="7.5" cy="10" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="10" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="7.5" cy="15" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  more: (
    <>
      <circle cx="10" cy="4.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="10" cy="10" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="10" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  arrowLeft: (
    <path d="M15.5 10h-11M9 5.5 4.5 10 9 14.5" strokeLinecap="round" strokeLinejoin="round" />
  ),
  arrowRight: (
    <path d="M4.5 10h11M11 5.5l4.5 4.5-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
  ),
  arrowDown: (
    <path d="M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
  ),
  arrowUp: (
    <path d="M10 15.5v-11M5.5 9 10 4.5 14.5 9" strokeLinecap="round" strokeLinejoin="round" />
  ),
  refresh: (
    <path
      d="M15.5 9.5a5.5 5.5 0 1 1-1.6-3.9M15.5 4v3.5H12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  restore: (
    <path
      d="M4.5 10a5.5 5.5 0 1 0 1.6-3.9M4.5 4v3.5H8M10 7.5V10l2 1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  trash: (
    <path
      d="M4.5 6h11M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  grid: (
    <>
      <rect x="4" y="4" width="5" height="5" rx="1" />
      <rect x="11" y="4" width="5" height="5" rx="1" />
      <rect x="4" y="11" width="5" height="5" rx="1" />
      <rect x="11" y="11" width="5" height="5" rx="1" />
    </>
  ),
  list: (
    <path d="M7.5 5.5h8M7.5 10h8M7.5 14.5h8M4.5 5.5h0M4.5 10h0M4.5 14.5h0" strokeLinecap="round" />
  ),
  upload: (
    <path
      d="M10 13V4.5M6.5 8 10 4.5 13.5 8M4.5 13.5v2h11v-2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  folderPlus: (
    <path
      d="M3.5 6.5a1 1 0 0 1 1-1h3.2l1.5 1.5h6.3a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1ZM10 9.5v3.5M8.25 11.25h3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  folder: (
    <path
      d="M3.5 6.5a1 1 0 0 1 1-1h3.2l1.5 1.5h6.3a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1Z"
      strokeLinejoin="round"
    />
  ),
  file: <path d="M5.5 3.5h5.5l3.5 3.5v9.5h-9ZM11 3.5V7h3.5" strokeLinejoin="round" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="13" height="11" rx="1.5" />
      <circle cx="7.5" cy="8.5" r="1.2" />
      <path d="m4 14 4-3.5 3 2.5 2-1.5 3 2.5" strokeLinejoin="round" />
    </>
  ),
  video: (
    <>
      <rect x="3.5" y="5" width="9.5" height="10" rx="1.5" />
      <path d="m13 8.5 3.5-2v7L13 11.5" strokeLinejoin="round" />
    </>
  ),
  columns: (
    <>
      <rect x="3.5" y="4.5" width="13" height="11" rx="1.5" />
      <path d="M8 4.5v11M12 4.5v11" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5" width="13" height="10" rx="1.5" />
      <path d="m4 6 6 4.5L16 6" strokeLinejoin="round" />
    </>
  ),
  phone: (
    <path
      d="M6.5 3.5h-2a1 1 0 0 0-1 1.1A12 12 0 0 0 15.4 16.5a1 1 0 0 0 1.1-1v-2l-3-1.2-1.4 1.4a8 8 0 0 1-4.3-4.3L9.2 8 8 5Z"
      strokeLinejoin="round"
    />
  ),
  user: (
    <>
      <circle cx="10" cy="7" r="3" />
      <path d="M4.5 16.5c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5" strokeLinecap="round" />
    </>
  ),
  bell: (
    <path
      d="M6 13.5V9a4 4 0 0 1 8 0v4.5l1.5 1.5h-11ZM8.5 16.5a1.5 1.5 0 0 0 3 0"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  pin: (
    <path
      d="M7.5 3.5h5l-.8 4.2 2.8 2.8v1.5h-9v-1.5l2.8-2.8ZM10 12v4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  filter: <path d="M4 5h12l-4.5 5.5V15l-3 1.5v-6Z" strokeLinejoin="round" />,
  logout: (
    <path
      d="M8 4.5H5.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H8M12 13.5l3.5-3.5L12 6.5M15.5 10h-8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  close: <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" strokeLinecap="round" />,
  search: (
    <>
      <circle cx="9" cy="9" r="5" />
      <path d="m16 16-3.4-3.4" strokeLinecap="round" />
    </>
  ),
  device: (
    <>
      <rect x="2.5" y="4" width="15" height="10" rx="1.5" />
      <path d="M7 17h6M10 14v3" strokeLinecap="round" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="9" width="11" height="7.5" rx="1.5" />
      <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
    </>
  ),
} as const;

export type AdminIconName = keyof typeof paths;

export function AdminIcon({
  name,
  className = "size-4.5",
  strokeWidth = 1.6,
}: {
  name: AdminIconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      className={`shrink-0 ${className}`}
    >
      {paths[name]}
    </svg>
  );
}
