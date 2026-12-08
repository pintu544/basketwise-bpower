const paths = {
  bag: "M5 8h14l1 13H4L5 8Zm4 1V6a3 3 0 1 1 6 0v3",
  search: "M21 21l-4.4-4.4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  compare: "M4 7h15l-3-3m3 3-3 3M20 17H5l3-3m-3 3 3 3",
  clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  chevron: "m7 10 5 5 5-5",
  check: "m5 12 4 4L19 6"
};

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
