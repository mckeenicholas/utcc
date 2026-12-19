# UTCC Scramble Service

This acts as a simple standalone microservice for generating WCA-compliant scrambles. It uses [`cubing.js`](https://github.com/cubing/cubing.js), which bundles the [`twips`](https://github.com/cubing/twips) Rust/WASM scramble generator.

### Info

This service is written in TypeScript and runs with Bun. It is designed to be deployed in a single Docker container and called from a backend service needing to generate scrambles.

Post-copy workarounds are applied to keep the generated scrambles in WCA notation:

- 2x2x2: `L`/`D`/`B` moves are remapped to `R`/`U`/`F`.
- 4x4x4: wide `L`/`D`/`B` moves are remapped to wide `R`/`U`/`F` moves.
- 6x6x6: 3-layer-wide `L`/`D`/`B` moves are remapped to 3-layer-wide `R`/`U`/`F` moves.
- Clock: moves are reordered to the WCA scramble order.

These remaps are ported from [Nogesma/cube-bot](https://codeberg.org/Nogesma/cube-bot) as a workaround for [cubing/twips#163](https://github.com/cubing/twips/issues/163).

### API

`POST /api/scrambles`

Request body:

```json
{
  "puzzleType": "333",
  "count": 5
}
```

Supported `puzzleType` values: `222`, `333`, `333bf`, `333fm`, `333mbf`, `333oh`, `444`, `444bf`, `555`, `555bf`, `666`, `777`, `clock`, `minx`, `pyram`, `skewb`, `sq1`.

Returns a JSON array of scramble strings. `count` is clamped to a maximum of 100.

Due to the computationally intensive nature of generating some scramble sequences, it is recommended that you don't expose this endpoint directly. You should also implement some authorization to prevent vulnerability to denial-of-service (DoS) attacks.

### Development

```sh
bun install
bun test
bun run src/index.ts
```
