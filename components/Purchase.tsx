import type { Stage } from "../lib/talk.ts";
import { Tray } from "./Character.tsx";
import { Icon } from "./Icon.tsx";
import { PLACES } from "./places.ts";

/** Each prop stays mounted through a retry. A changed key means a new purchase. */
export function Purchase({ stage: { scene, deal }, leaving }: { stage: Stage; leaving: boolean }) {
  const { item, quantity, paid, twist } = deal;
  const props = { "aria-hidden": true, "data-leaving": leaving || undefined };
  if (scene === "bus" && item === "ticket" && quantity) {
    return (
      <div className="tickets" data-paid={paid !== null} {...props}>
        {Array.from({ length: quantity }, (_, i) => <i key={i}><Icon name="bus" /></i>)}
      </div>
    );
  }
  if (scene === "fruit" && (item === "apple" || item === "orange") && quantity) {
    return (
      <div className="fruit-order" {...props}>
        <img src={PLACES.fruit.picture} alt="" />
        <Tray item={item} count={quantity} />
        <b>{Array.from({ length: quantity }, (_, i) => <span key={i}>{i + 1}</span>)}</b>
      </div>
    );
  }
  if (scene === "shop" && (item === "milk" || item === "curd" || item === "rice")) {
    // Rice follows the dairy packet. Only the 'bag' visit purchases a bag.
    return (
      <div className="shopping" {...props}>
        <i className={twist === "stock" || item === "curd" ? "curd" : "milk"} />
        {item === "rice" && <i className="rice" />}
      </div>
    );
  }
  return null;
}
