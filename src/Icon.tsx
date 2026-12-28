const paths = {
  nib: 'M12 3l6 9-4 7h-4l-4-7zM12 3v9M10 22h4',
  scissors: 'M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM8.5 8L20 18M8.5 16L20 6',
  shredder: 'M7 10V3h10v7M3 10h18v5H3zM7 18v3M12 18v4M17 18v3',
  door: 'M4 21h16M6 21V4l9 2v15M15 5h3v16M12 12v2',
  hourglass: 'M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9',
  boomerang: 'M4 5c9-2 17 6 15 15l-4-1c1-6-4-11-10-10z',
  grip: 'M4 8h16M4 12h10M4 16h16',
  lamp: 'M8 3h8l3 9H5zM12 12v8M8 21h8',
  crescent: 'M15 3a9 9 0 106 13A8 8 0 0115 3zM19 4v4M17 6h4',
  share: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-9 14-9 14 0M19 7v8M15 11h8',
  tally: 'M5 5v14M10 5v14M15 5v14M2 16L19 8',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
