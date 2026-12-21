/** Line icons shared by the homepage controls. */
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  copy: 'M9 10a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2zM5 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5',
  moon: 'M21.5 13.2A9.6 9.6 0 1 1 10.8 2.5a8 8 0 0 0 10.7 10.7z',
  shuffle:
    'M3 6h2c6 0 7 12 13 12h3m-4-4 4 4-4 4M3 18h2c2 0 3-1.5 4-3M14 8c1-1 2-2 4-2h3m-4-4 4 4-4 4',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 3l-4 18',
};

export function Icon({
  name,
  size = 20,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
