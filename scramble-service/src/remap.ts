import { Alg, AlgBuilder, Move, type QuantumMove } from "cubing/alg";

// Face indices match the order used by twips/cubing.js: R, U, F, L, D, B.
const R = 0;
const U = 1;
const F = 2;
const L = 3;
const D = 4;
const B = 5;
const FACE_NAMES = ["R", "U", "F", "L", "D", "B"] as const;

const AXIS_X = 0;
const AXIS_Y = 1;
const AXIS_Z = 2;
const AXIS_NAMES = ["x", "y", "z"] as const;

type Face = 0 | 1 | 2 | 3 | 4 | 5;
type Axis = 0 | 1 | 2;
type EvenCubePuzzle = "222" | "444" | "666";

class Orientation {
  private readonly faces: Face[] = [R, U, F, L, D, B];
  private readonly axes: [Axis, number][] = [
    [AXIS_X, 1],
    [AXIS_Y, 1],
    [AXIS_Z, 1],
  ];

  rotate(axis: Axis): void {
    if (axis === AXIS_X) {
      const tmp = this.faces[U];
      this.faces[U] = this.faces[F];
      this.faces[F] = this.faces[D];
      this.faces[D] = this.faces[B];
      this.faces[B] = tmp;

      const tmpAxis = this.axes[AXIS_Y];
      this.axes[AXIS_Y] = this.axes[AXIS_Z];
      this.axes[AXIS_Z] = tmpAxis;
      this.axes[AXIS_Z][1] *= -1;
    } else if (axis === AXIS_Y) {
      const tmp = this.faces[F];
      this.faces[F] = this.faces[R];
      this.faces[R] = this.faces[B];
      this.faces[B] = this.faces[L];
      this.faces[L] = tmp;

      const tmpAxis = this.axes[AXIS_X];
      this.axes[AXIS_X] = this.axes[AXIS_Z];
      this.axes[AXIS_Z] = tmpAxis;
      this.axes[AXIS_Z][1] *= -1;
    } else {
      const tmp = this.faces[U];
      this.faces[U] = this.faces[L];
      this.faces[L] = this.faces[D];
      this.faces[D] = this.faces[R];
      this.faces[R] = tmp;

      const tmpAxis = this.axes[AXIS_Y];
      this.axes[AXIS_Y] = this.axes[AXIS_X];
      this.axes[AXIS_X] = tmpAxis;
      this.axes[AXIS_X][1] *= -1;
    }
  }

  get(face: Face): Face {
    return this.faces.indexOf(face) as Face;
  }

  getAxis(axis: Axis): Axis {
    return this.axes.findIndex(([a]) => a === axis) as Axis;
  }
}

function parseFace(family: string): Face | null {
  switch (family[0]) {
    case "R": {
      return R;
    }
    case "U": {
      return U;
    }
    case "F": {
      return F;
    }
    case "L": {
      return L;
    }
    case "D": {
      return D;
    }
    case "B": {
      return B;
    }
    default: {
      return null;
    }
  }
}

function parseAxis(family: string): Axis | null {
  switch (family[0]) {
    case "x": {
      return AXIS_X;
    }
    case "y": {
      return AXIS_Y;
    }
    case "z": {
      return AXIS_Z;
    }
    default: {
      return null;
    }
  }
}

function mod4(amount: number): number {
  return ((amount % 4) + 4) % 4;
}

// cubing.js deprecates these QuantumMove accessors without exposing replacements.
function quantumFamily(quantum: QuantumMove): string {
  // oxlint-disable-next-line typescript/no-deprecated
  return quantum.family;
}

function quantumInnerLayer(quantum: QuantumMove): number | null {
  // oxlint-disable-next-line typescript/no-deprecated
  return quantum.innerLayer;
}

function remapMove(
  move: Move,
  orientation: Orientation,
  puzzle: EvenCubePuzzle,
): Move {
  const { quantum } = move;
  const family = quantumFamily(quantum);

  const face = parseFace(family);
  if (face === null) {
    const axis = parseAxis(family);
    if (axis === null) {
      // Leave unknown moves (slices, comments, etc.) untouched.
      return move;
    }
    return move.modified({ family: AXIS_NAMES[orientation.getAxis(axis)] });
  }

  const suffix = family.slice(1);
  const mapped = orientation.get(face);
  let newFamily = FACE_NAMES[mapped];

  // Remap all LBD moves on 2x2, wide LBD moves on 4x4, and 3-wide LBD
  // moves on 6x6. This matches the WCA scramble notation conventions.
  const shouldRemap =
    puzzle === "222" ||
    (puzzle === "444" && suffix.length > 0) ||
    (puzzle === "666" && suffix.length > 0 && quantumInnerLayer(quantum) === 3);

  if (shouldRemap) {
    if (mapped === L) {
      newFamily = "R";
      for (let i = 0; i < mod4(move.amount); i++) {
        orientation.rotate(AXIS_X);
      }
    } else if (mapped === D) {
      newFamily = "U";
      for (let i = 0; i < mod4(move.amount); i++) {
        orientation.rotate(AXIS_Y);
      }
    } else if (mapped === B) {
      newFamily = "F";
      for (let i = 0; i < mod4(move.amount); i++) {
        orientation.rotate(AXIS_Z);
      }
    }
  }

  return move.modified({ family: newFamily + suffix });
}

function remapClock(alg: Alg): Alg {
  const FIRST_HALF_ORDER = [
    "UR_PLUS_",
    "DR_PLUS_",
    "DL_PLUS_",
    "UL_PLUS_",
    "U_PLUS_",
    "R_PLUS_",
    "D_PLUS_",
    "L_PLUS_",
    "ALL_PLUS_",
  ] as const;
  const SECOND_HALF_ORDER = [
    "U_PLUS_",
    "R_PLUS_",
    "D_PLUS_",
    "L_PLUS_",
    "ALL_PLUS_",
  ] as const;

  const nodes = [...alg.childAlgNodes()];
  if (nodes.length !== 15) {
    return alg;
  }

  const first = nodes.slice(0, 9);
  const [rotation, ...second] = nodes.slice(9);

  const builder = new AlgBuilder();

  for (const family of FIRST_HALF_ORDER) {
    const move = first.find(
      (node): node is Move =>
        node instanceof Move && quantumFamily(node.quantum) === family,
    );
    if (!move) {
      return alg;
    }
    builder.push(move);
  }

  builder.push(rotation);

  for (const family of SECOND_HALF_ORDER) {
    const move = second.find(
      (node): node is Move =>
        node instanceof Move && quantumFamily(node.quantum) === family,
    );
    if (!move) {
      return alg;
    }
    builder.push(move);
  }

  return builder.toAlg();
}

function evenCubePuzzleForEvent(event: string): EvenCubePuzzle | null {
  switch (event) {
    case "222": {
      return "222";
    }
    case "444":
    case "444bf": {
      return "444";
    }
    case "666": {
      return "666";
    }
    default: {
      return null;
    }
  }
}

export function remapScramble(scramble: Alg | string, event: string): Alg {
  const alg =
    typeof scramble === "string" ? Alg.fromString(scramble) : scramble;

  if (event === "clock") {
    return remapClock(alg);
  }

  const puzzle = evenCubePuzzleForEvent(event);
  if (puzzle === null) {
    return alg;
  }

  const orientation = new Orientation();
  const builder = new AlgBuilder();

  for (const node of alg.childAlgNodes()) {
    if (node instanceof Move) {
      builder.push(remapMove(node, orientation, puzzle));
    } else {
      builder.push(node);
    }
  }

  return builder.toAlg();
}
