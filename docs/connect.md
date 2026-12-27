# Connecting the street, the art, the motion and the sound

The learning logic lives in `lib`. The street, artwork, fruit interactions, motion and sound are built separately. This
is what they can rely on. The logic never waits for any of it: an animation can be late, or missing, and the
conversation still works.

## What's happening now: `Stage`

`app.talk.stage` in React, described in `lib/talk.ts`. The same values are on `<main>` as `data-` attributes, so plain CSS
or a script outside React can use them.

| `stage` | On `<main>` | Values |
| --- | --- | --- |
| `scene` | `data-scene` | `auto` `coffee` `way` `house` `fruit` `shop` `bus`. On the errand it changes as they move on |
| `round` | `data-round` | Which question they're answering now, see below |
| `phase` | `data-phase` | See below |
| `reply` | `data-reply` | Which good answer they just gave, only in `accepted` and `complete` |
| `deal.item` | `data-item` | `banana` `orange` `apple` `milk` `curd` `rice` `ticket` |
| `deal.quantity` | `data-quantity` | Kilos of fruit (`0.5` `1` `2`), packets or tickets |
| `deal.asked` | `data-asked` | Rupees he first asked for |
| `deal.price` | `data-price` | Rupees now. Lower than `asked` means they've bargained |
| `deal.paid` | `data-paid` | Rupees they gave him |
| `deal.twist` | `data-twist` | What's different this visit, see below |
| `money` | `data-money` | What's left on the errand, and nothing anywhere else |

A value that isn't known yet is `null` in React and missing from `<main>`.

| `phase` | What it means | Good moment for |
| --- | --- | --- |
| `asking` | Their turn, nothing said yet in this conversation | idle |
| `listening` | The microphone is on | **no sound at all**, or it ends up in the recording |
| `checking` | It's being worked out, about a second | a small wait |
| `accepted` | Their last answer worked. `reply` and `deal` say what they did | the fruit in the bag, the price falling, the money changing hands |
| `retry` | He understood, but it wasn't it. `round` is the same | a kind shake of the head |
| `unheard` | He couldn't make it out. It may not be their mistake | neutral, never like a wrong answer |
| `complete` | The last answer worked and he's saying goodbye | the ending |

`accepted` lasts until they speak again, and by then `round` is already the next question. So go by `reply` and `deal` for what
just happened, and by `round` for what comes next. When the same answer is given twice, `stage` looks the same, so start
one-off animations from `talk.reaction`, which is a new object after every answer.

A wrong set of cards is also a `retry`.

## Rounds and replies

In order. Replies with a `/` between them are all right, unless this visit's twist asks for one of them.

| Scene | Round | `reply` |
| --- | --- | --- |
| `fruit` | `pick` | `banana` / `orange` / `apple` |
| | `weight` | `half` / `one` / `two` |
| | `price` | `how-much` / `came-to` / `short` |
| | `less` | `less` / `too-much` / `offer` |
| | `settle` | `pay` / `here` |
| `shop` | `milk` | `milk`, or `curd` / `yes` when there's no milk |
| | `rice` | `rice` |
| | `bag` | `no` / `have`, or `yes` / `okay` when they forgot theirs |
| | `total` | `upi` / `has-upi` / `pay` / `here`, or only `pay` / `here` when it's cash |
| `bus` | `going` | `going` / `want` |
| | `ticket` | `one` / `two` |
| | `fare` | `pay` / `here`, or `none` / `note` when they have no change |
| | `tell` | `tell` / `if-comes` / `when` |
| `way` | `straight` | `straight` / `formal` / `english-word` |
| | `left` | `left` / `take`, or `right` / `take` |
| | `stop` | `stop` / `short`, or `ahead` / `go-on` |
| `coffee` | `coffee` | `order` / `want` |
| | `sugar` | `less` / `kammi` / `not-much` |
| | `pay` | `how-much` / `short` / `to-give` |
| `house` | `clean` | `sweep-mop` / `clean-up` |
| | `time` | `at-eight` / `morning` |
| | `dayoff` | `no-problem` / `okay` |

The errand uses the same names, in this order: `ticket` `fare` `pick` `weight` `less` `settle` `milk` `total`.

In the auto, `round` is the line they're being helped with (`destination` `too_costly` `ask_reduce` `meter` `accept`), only
`asked`, `price` and `paid` are used, and what he does is in `talk.reaction`.

## What's different this visit: `twist`

The first visit has none. After that each visit changes one thing, in turn, and only once they've met the words for it.

| Scene | `twist` | What to show |
| --- | --- | --- |
| `fruit` | `stock` | No bananas |
| | `weight` | They need half a kilo |
| | `price` | Fruit costs ₹20 more a kilo |
| `shop` | `stock` | No milk, only curd |
| | `bag` | They forgot their bag |
| | `cash` | No UPI |
| `bus` | `two` | A friend is with them |
| | `change` | They have no change |
| `way` | `right` | The turn is to the right |
| | `ahead` | Home is a little further on |

## Picking fruit by touch

If tapping a fruit should ever answer for them, it has to go through the cards, so it's never counted as something they
said: `talk.task.cards.pick(wordId)` and then `cards.check`. The word ids are `baalehannu`, `kittale` and `sebu`. `cards`
is null when the line isn't being built from cards, and then a tap may only be decoration. It must not show or say the
Kannada word, or a spoken answer would count as remembered when it wasn't.

## Prices

All in `lib/deal.ts`, and nowhere else. A kilo is ₹60 for bananas, ₹80 for oranges and ₹100 for apples. He comes down by ₹10,
once. A ticket is ₹20, a packet of milk or curd ₹30, a kilo of rice ₹60, a bag ₹10. The errand starts with ₹200. The tests
play every way through it, so changing a price is safe as long as they pass.

## The street: `app.street`

`next` is the one thing to do next: a scene, or `errand`. `places[scene]` has its three levels. `hoods` lists the
neighbourhoods that are open, `koramangala` and then `jayanagar`, and `isErrandOpen` is the errand. Which places are where is `NEIGHBOURHOODS` in
`lib/neighbourhoods.ts`. Jayanagar opens after the first level of all four Koramangala places. `app.go(spot, { level })` goes somewhere,
and `Explore` gets it as `onGo`.

Right after it opens, `app.ending.opened` is `jayanagar`, once.

## Where the new pictures go

- **The street**: `STOPS` in `components/Explore.tsx` has where Biscuit waits and where the camera moves in, and `.marker.fruit` and so on
  in `app/globals.css` have the heights. Jayanagar uses the Koramangala picture for now, with its own markers.
- **People**: the fruit seller and the conductor have no picture yet, so `SCENERY` in `components/Character.tsx` shows part of the
  street. Add theirs to `FACES` and `AT`, and take the place out of `SCENERY`. The shopkeeper borrows the coffee seller's.
- **Endings**: the three new places and the errand use `pack.webp`. See `components/places.ts`.

Keep `lib`, `content` and `app/api` for the learning side. If you need a value that isn't here, ask for it, or
add it to `Stage`.
