const box = "M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z";

const paths = {
  plus: "M12 4v16M4 12h16",
  open: box,
  door: `${box}M16 11v2`,
  drawers: `${box}M4 12h16M10.5 8h3M10.5 16h3`,
  several: "M4 5h7v6H4zM13 13h7v6h-7zM15 8l2 2 4-5M4 16l2 2 4-5",
  join: "M3 6h18v12H3zM8 12h8M10 9.5 7.5 12l2.5 2.5M14 9.5l2.5 2.5-2.5 2.5",
  split: "M3 6h18v12H3zM12 6v12",
  remove: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  undo: "M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10H9",
  redo: "m16 5 4 4-4 4M20 9H10a5 5 0 0 0 0 10h5",
  left: "M4 12a8 4 0 1 0 8-4H5M8 5 5 8l3 3",
  right: "M20 12a8 4 0 1 1-8-4h7M16 5l3 3-3 3",
  peek: "M5 21V3h14v18M5 3l8 3v18l-8-3M10 13v1.5",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4",
  again: "M4 4v5h5M4.6 9a8 8 0 1 1-.6 4",
  nothing: "M5 5l14 14M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18",
  books: "M4 4h4v16H4zM8 7h4v13H8zM13 7.5l4-1.2L20.5 19l-4 1.2z",
  lamp: "M4 12a8 8 0 0 1 16 0zM12 12v8M8 20h8",
  radio: "M3 9h18v10H3zM7 9l9-5M6 12.5h6M6 15.5h6M17 12.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2",
  cat: "M5 20V5l4 3h6l4-3v15zM9.5 12.5v.5M14.5 12.5v.5M11 16h2",
  plant: "M8 15h8l-1 6H9zM12 15V9M12 11C7 11 5 8 5 4c5 0 7 3 7 7M12 9c0-4 2-6 7-6 0 5-3 7-7 7",
  cups: "M6 12h10v8H6zM7.5 4h8v8h-8zM16 14h2.5v3.5H16M15.5 6H18v3.5h-2.5",
  oranges: "M3 13h18c0 4-3 7-6 7H9c-3 0-6-3-6-7M5.5 13a3.3 3.3 0 1 1 6 0M12.5 13a3.3 3.3 0 1 1 6 0",
};

export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
