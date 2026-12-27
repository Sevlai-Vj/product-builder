import { thingNames, type Part } from "@/lib/shelf";
import { Icon, type IconName } from "./Icon";
import { Panel } from "./Panel";

const places = [["Left", "Right"], ["Left", "Middle", "Right"]];
const icons: IconName[] = ["nothing", "books", "lamp", "radio", "cat", "plant", "cups", "oranges"];

type Props = {
  part: Part;
  slot: number;
  onSlot: (slot: number) => void;
  onChoose: (thing: number) => void;
  onClose: () => void;
};

export function ThingPicker({ part, slot, onSlot, onChoose, onClose }: Props) {
  return (
    <Panel title="What stands inside?" onClose={onClose} isLow>
      {part.wide > 1 && (
        <div className="slots" role="group" aria-label="Place in the part">
          {places[part.wide - 2].map((name, i) => (
            <button key={name} type="button" aria-pressed={i === slot} onClick={() => onSlot(i)}>
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="things" role="group" aria-label="Thing">
        {thingNames.map((name, thing) => (
          <button key={name} type="button" aria-pressed={part.things[slot] === thing} onClick={() => onChoose(thing)}>
            <Icon name={icons[thing]} />
            {name}
          </button>
        ))}
      </div>
    </Panel>
  );
}
