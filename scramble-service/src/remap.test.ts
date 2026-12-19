import { describe, expect, test } from "bun:test";

import { remapScramble } from "./remap";

describe("remapScramble", () => {
  test("remaps all LDB moves on 2x2", () => {
    expect(
      remapScramble("F2 R U' L U2 F' U F U' L' U'", "222").toString(),
    ).toBe("F2 R U' R F2 U' R F R' F' U'");
    expect(remapScramble("L U R", "222").toString()).toBe("R F U");
  });

  test("remaps wide LDB moves on 4x4", () => {
    expect(
      remapScramble(
        "U' L2 U B2 U' B2 U' R2 U2 F2 L' D B' R2 B L F R' D Rw2 D Uw2 R' Rw2 U2 R' Rw2 L D' R2 Fw2 U L Fw' D' U' Uw2 B2 Fw L Uw2 Fw Uw' F' Lw F2 Lw",
        "444",
      ).toString(),
    ).toBe(
      "U' L2 U B2 U' B2 U' R2 U2 F2 L' D B' R2 B L F R' D Rw2 D Uw2 R' Rw2 U2 R' Rw2 L D' R2 Fw2 U L Fw' D' U' Uw2 B2 Fw L Uw2 Fw Uw' F' Rw U2 Rw",
    );
  });

  test("remaps 3-wide LDB moves on 6x6", () => {
    expect(
      remapScramble(
        "3Lw2 3Fw' Bw' 3Uw' R Rw 3Fw' 3Dw2 L2 3Bw' U' 3Dw2 3Bw L Rw' B' 3Rw2 3Fw' 3Rw' B' Bw 3Bw U 3Bw' Rw2 B Bw2 3Lw Dw' Lw' Fw 3Lw2 D' 3Rw F 3Dw' Lw2 Bw' R' B2 D2 3Dw2 L 3Fw D' Dw2 F' 3Fw2 Rw2 F' Bw2 Rw2 U2 F Fw' Lw 3Uw2 Lw' Rw2 Fw' Rw' F' 3Bw' 3Dw L2 Fw' 3Fw Rw2 3Dw Rw' 3Rw' 3Dw' R2 3Rw2 U' Bw2 R' Bw L' Rw'",
        "666",
      ).toString(),
    ).toBe(
      "3Rw2 3Fw' Fw' 3Rw' U Uw 3Fw' 3Uw2 L2 3Fw' L' 3Rw2 3Fw L Rw' B' 3Rw2 3Fw' 3Rw' B' Bw 3Fw R 3Fw' Rw2 B Bw2 3Rw Fw' Lw' Uw 3Rw2 B' 3Rw D 3Fw' Dw2 Lw' U' L2 B2 3Fw2 U 3Rw D' Dw2 L' 3Rw2 Bw2 L' Rw2 Bw2 D2 L Lw' Fw 3Uw2 Bw' Fw2 Rw' Fw' R' 3Rw' 3Fw U2 Rw' 3Rw Dw2 3Fw Dw' 3Uw' 3Rw' D2 3Uw2 R' Bw2 D' Bw U' Dw'",
    );
  });

  test("reorders clock moves to WCA order", () => {
    expect(
      remapScramble(
        "U2- R4- D5- L0+ ALL1+ UR1+ DR2+ DL2- UL4+ y2 U5- R5- D3+ L3- ALL3-",
        "clock",
      ).toString(),
    ).toBe(
      "UR1+ DR2+ DL2- UL4+ U2- R4- D5- L0+ ALL1+ y2 U5- R5- D3+ L3- ALL3-",
    );
  });
});
