# Wedding Game 2: Luck in Mahjong

Open `index.html` in Chrome or Edge. This project runs entirely offline.

## Original Anisimova art

The 42 numbered, honor, flower and season tiles under `assets/*.png` are **individual crops directly from the original Mahjong.eps** supplied in the user's Anisimova Mahjong Game Pack ZIP. They preserve the author's exact artwork, including tile frame and texture. The cropping error in the prior release has been fixed by mapping every tile to its actual row and column in the 3584×2691 rendered EPS, with each individual crop inspected via a contact sheet.

**Correct mapping:** top row dots 1–9, second row bamboo 1–9, third row characters 1–9, fourth row winds and dragons, bottom row seasons 1–4 followed by flowers 1–4. These are the designs from the actual purchased/downloaded artwork, not recreations.

Anisimova pack does not contain Singapore animal tiles. The four animal tiles remain clearly separate SVG illustrations. Attribution and licensing details: https://anisimova.itch.io/anisimovas-mahjong-game-pack (check the original license before redistributing assets).

## Game settings

Si Ching & Jun Yuan · 26 December 2026 · Wedding Game 2: Luck in Mahjong. Includes bilingual prize instructions, one horizontal row, editable header, planned round counts, regenerate without using a round, no repeated winning tiles in a plan, one waiting tile per standard hand, no 4 winning tile, excluded special hands and default minimum 1 visible tai and optional 5-visible-tai filter. No timer.

The optional tai calculator is a simplified filter, not an exhaustive Singapore Mahjong scoring engine. Confirm 5-tai scoring against your house rules before use.

## Navigation and unique answers

- **Back** returns to the previous planned round and shows its retained hand. In free play it navigates the previous generated round. **Next** returns to the following retained round when navigating backward.
- **Regenerate** replaces the current hand without consuming a planned round. The replaced answer is permanently retired during that game; it will not be used again. Planned future answers are reserved from the start.
- Animal answers are limited to 4; Hua Hu answers are limited to 6 because **flower-4 (red 4)** and **season-4 (blue 4)** are excluded as winning tiles. These two tiles still appear in a Hua Hu displayed hand when they aren't the missing tile.
- If the requested bonus category has no unused winning answer, the generator switches between Animals and Hua Hu. Once all 10 eligible bonus answers are used or reserved, the game explains that no unique replacement can be generated.
- Hua Hu displays tiles in number order, red then blue: 1R, 1B, 2R, 2B, etc. Number/colour badges appear below their original Anisimova artwork.
- Starting a new planned game resets the answer history. The selected planned number of total rounds is preserved, even if a bonus round switches categories.


Event presentation: Round type, minimum tai, decorative bonus tiles, wedding details/display settings, and fullscreen controls are hidden. Their existing defaults and JavaScript behaviour are retained. The round planner remains visible.


Celebration: finishing planned rounds triggers non-blocking falling confetti and a larger congratulations message. Back and starting another round remove the effect. Reduced-motion preferences are respected.


The game uses PNG images from Anisimova?s Mahjong game pack for all 42 numbered, honor, flower and season tiles. The four Singapore animal tiles use separate SVG illustrations.

## Artwork attribution

The 42 numbered, honor, flower and season tile images are from [Anisimova's Mahjong game pack](https://anisimova.itch.io/anisimovas-mahjong-game-pack). The creator permits use and modification and requests that the files not be resold. Separate animal tile illustrations are part of this project.
