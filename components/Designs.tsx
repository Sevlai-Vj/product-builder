import { colours, designs, edges, fromLink, legs, nameOf, partSize, type Part } from "@/lib/shelf";
import { Panel } from "./Panel";

const { width, height } = partSize;
const insides = { open: "#4a102340", door: "none", drawers: "#dcb27c" };

function Drawing({ parts }: { parts: Part[] }) {
  const { left, right, rows } = edges(parts);
  const ground = parts.filter((part) => part.y === 0 && part.x > left);
  const feet = [left * width + 6, ...ground.map((part) => part.x * width), right * width - 6];
  const whole = { wide: (right - left) * width, high: rows * height + legs };

  return (
    <svg viewBox={`${left * width - 4} ${-whole.high - 4} ${whole.wide + 8} ${whole.high + 8}`} aria-hidden="true">
      {feet.map((x) => (
        <path key={x} d={`M${x} ${-legs - 4}V-2`} stroke="#c99659" strokeWidth="4" strokeLinecap="round" />
      ))}
      {parts.map((part) => {
        const { kind, wide, high } = part;
        const paint = colours[part.colour].paint;
        const box = { x: part.x * width, y: -legs - (part.y + high) * height, w: wide * width, h: high * height };
        return (
          <g key={nameOf(part)}>
            <rect x={box.x + 0.5} y={box.y + 0.5} width={box.w - 1} height={box.h - 1} rx="6" fill={paint} />
            <rect x={box.x + 4} y={box.y + 4} width={box.w - 8} height={box.h - 8} rx="3" fill={insides[kind]} />
            {kind === "door" && <circle cx={box.x + box.w - 10} cy={box.y + box.h / 2} r="2.5" fill="#dcb27c" />}
            {kind === "drawers" && (
              <path d={`M${box.x + 4} ${box.y + box.h / 2}h${box.w - 8}`} stroke="#4a1023" strokeWidth="1.5" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

type Props = { onChoose: (parts: Part[]) => void; onClose: () => void };

export function Designs({ onChoose, onClose }: Props) {
  return (
    <Panel title="Start again with" onClose={onClose}>
      <div className="designs">
        {designs.map(({ name, link }) => (
          <button key={name} onClick={() => onChoose(fromLink(link))}>
            <Drawing parts={fromLink(link)} />
            {name}
          </button>
        ))}
      </div>
    </Panel>
  );
}
