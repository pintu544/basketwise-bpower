const paths = {
  bag: "M5 8h14l1 13H4L5 8Zm4 1V6a3 3 0 1 1 6 0v3",
  shop: "M3 9l2-5h14l2 5v2a3 3 0 0 1-5 2 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-5-2V9Zm2 5v6h14v-6m-9 6v-4h4v4",
  receipt: "M6 3l3 2 3-2 3 2 3-2v18l-3-2-3 2-3-2-3 2V3Zm3 6h6m-6 4h6",
  search: "M21 21l-4.4-4.4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  compare: "M4 7h15l-3-3m3 3-3 3M20 17H5l3-3m-3 3 3 3",
  clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  chevron: "m7 10 5 5 5-5",
  minus: "M5 12h14",
  plus: "M5 12h14m-7-7v14",
  check: "m5 12 4 4L19 6"
};

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
