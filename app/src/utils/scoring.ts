import type { Discretization, Score, VelocitySpace, PressureSpace, MeshType } from '../types';
import type { ExtraOption } from '../types';

/**
 * Determines if a velocity-pressure space combination is stable (inf-sup stable).
 * Returns: [isStable, optimalConvergence, pressureRobust]
 *
 * Rules are derived from the cheat-sheet table (table.tex):
 *   \used  = required      \unus = must be absent      \irr = irrelevant
 *
 * Key rule: every discontinuous velocity space (Pk*, BDMk, RT0) requires IP to
 * be stable at all. Additional extras can enable or improve optimality/robustness.
 */
// Internal rule engine — call validateStability (below) instead.
function validateStabilityRaw(
  velocitySpace: VelocitySpace | null,
  pressureSpace: PressureSpace | null,
  extras: ExtraOption[] = [],
  meshType: MeshType = 'unstructured'
): [boolean, boolean, boolean] {
  if (!velocitySpace || !pressureSpace) return [false, false, false];

  const v = velocitySpace;
  const p = pressureSpace;

  const hasIP  = extras.includes('IP');
  const hasBP  = extras.includes('BP');
  const hasPJ  = extras.includes('PJ');
  const hasALF = extras.includes('Alfeld');
  const hasPS  = extras.includes('PS');
  const hasP3B = extras.includes('P3Bubble');

  const isCR  = v === 'CR';
  const isRT0 = v === 'RT0';
  const isBDM = (x: string) => ['BDM1','BDM2','BDM3','BDM4'].includes(x);
  const isDG  = (x: string) => ['P1*','P2*','P3*','P4*'].includes(x);
  const isCont = (x: string) => ['P1','P2','P3','P4'].includes(x);
  // Needs IP: discontinuous Galerkin (DG) stars, H(div)-conforming BDM, and RT0
  const isDisc = isDG(v) || isBDM(v) || isRT0;

  const vDeg: Record<string, number> = {
    P1:1,'P1*':1,CR:1,BDM1:1,RT0:1,
    P2:2,'P2*':2,BDM2:2,
    P3:3,'P3*':3,BDM3:3,
    P4:4,'P4*':4,BDM4:4
  };
  const vk = vDeg[v] ?? 0;

  const isT1 = meshType === 'type_one';
  const isCu = meshType === 'curved';
  const isUn = meshType === 'unstructured';
  const isSi = meshType === 'singular_vertex';

  // ─── P0 pressure ────────────────────────────────────────────────────────────
  if (p === 'P0') {
    if (isCR) return [true, true, false];
    if (v === 'P1') {
      // Needs PS (on un/si/t1) or PJ; unstable without both
      if (hasPS) return [true, true, !isCu]; // p-robust except on curved
      if (hasPJ) return [true, true, false];
      return [false, false, false];
    }
    if (isRT0 || v === 'BDM1') {
      if (!hasIP) return [false, false, false];
      return [true, true, !hasPJ]; // p-robust unless PJ is present
    }
    if (v === 'P1*') {
      if (!hasIP) return [false, false, false];
      return [true, true, false];
    }
    if (isCont(v) && vk >= 2) return [true, false, false]; // P2, P3, P4: stable, not optimal
    if (isDisc && vk >= 2) {
      if (!hasIP) return [false, false, false];
      return [true, false, false]; // P2*, P3*, P4*, BDM2+ need IP
    }
    return [false, false, false];
  }

  // ─── P1 pressure ────────────────────────────────────────────────────────────
  if (p === 'P1') {
    if (isDisc && !hasIP) return [false, false, false];

    if (v === 'P1' || isCR) {
      // Needs BP or P3Bubble; IP is irrelevant for this pair
      if (hasBP || hasP3B) return [true, false, false];
      return [false, false, false];
    }
    if (v === 'P1*' || v === 'BDM1' || isRT0) {
      if (!hasIP) return [false, false, false];
      // Also needs BP or P3B beyond just IP
      if (hasBP || hasP3B) return [true, false, false];
      return [false, false, false];
    }
    if (v === 'P2') {
      if (hasBP) return [true, false, false]; // BP degrades optimality but stabilises t1
      if (isT1) return [false, false, false];  // Taylor-Hood unstable on type-one mesh
      return [true, true, false];              // optimal on un/cu/si
    }
    if (v === 'P2*' || v === 'BDM2') {
      if (!hasIP) return [false, false, false];
      if (hasBP) return [true, false, false]; // BP kills optimality
      return [true, true, false];
    }
    if (isCont(v) && vk >= 3) return [true, false, false];          // P3, P4
    if (isDisc && hasIP && vk >= 3) return [true, false, false];    // P3*, BDM3, P4*, BDM4
    return [false, false, false];
  }

  // ─── P1* pressure ───────────────────────────────────────────────────────────
  if (p === 'P1*') {
    if (isDisc && !hasIP) return [false, false, false];

    if (v === 'P1') {
      if (hasBP && (hasPS || hasPJ)) return [true, false, false];
      if (hasPJ && hasP3B) return [true, false, false];
      return [false, false, false];
    }
    if (isCR) {
      if (hasBP) return [true, false, false];
      return [false, false, false];
    }
    if (v === 'P1*' || v === 'BDM1' || isRT0) {
      if (!hasIP) return [false, false, false];
      if (hasBP) return [true, false, false];
      if (hasPJ && hasP3B) return [true, false, false];
      return [false, false, false];
    }
    if (v === 'P2') {
      if (hasBP) return [true, false, false];
      if (hasPJ) return [true, true, false];
      if (hasP3B) return [true, true, false];
      if (hasALF || hasPS) {
        const pRobust = isUn || isSi || isT1;
        return [true, true, pRobust];
      }
      // P2+P1* on type-one without stabilization extras: stable, not optimal, p-robust
      if (isT1) return [true, false, true];
      return [false, false, false];
    }
    if (v === 'BDM2') {
      if (!hasIP) return [false, false, false];
      if (hasBP) return [true, false, false];
      if (!hasPJ) return [true, true, true]; // no PJ → p-robust
      return [true, true, false];
    }
    if (v === 'P2*') {
      if (!hasIP) return [false, false, false];
      return [true, true, false];
    }
    if (isCont(v) && vk >= 3) return [true, false, false];
    if (isDisc && hasIP && vk >= 3) return [true, false, false];
    return [false, false, false];
  }

  // ─── P2 pressure ────────────────────────────────────────────────────────────
  if (p === 'P2') {
    if (isDisc && !hasIP) return [false, false, false];

    if (isCR) {
      return hasBP ? [true, false, false] : [false, false, false];
    }
    if (isCont(v) && vk <= 2) { // P1, P2 continuous
      return hasBP ? [true, false, false] : [false, false, false];
    }
    if (v === 'P3') {
      return hasBP ? [true, false, false] : [true, true, false]; // TH without BP
    }
    if (v === 'P4') {
      return [true, false, false];
    }
    // Discontinuous vk ≤ 2 needs IP + BP
    if (isDisc && vk <= 2) {
      return (hasIP && hasBP) ? [true, false, false] : [false, false, false];
    }
    if (v === 'P3*' || v === 'BDM3') {
      if (!hasIP) return [false, false, false];
      return hasBP ? [true, false, false] : [true, true, false];
    }
    if (isDisc && vk >= 4) { // P4*, BDM4
      return hasIP ? [true, false, false] : [false, false, false];
    }
    return [false, false, false];
  }

  // ─── P2* pressure ───────────────────────────────────────────────────────────
  if (p === 'P2*') {
    if (isDisc && !hasIP) return [false, false, false];

    if (v === 'P1') {
      return (hasBP && (hasPS || hasPJ)) ? [true, false, false] : [false, false, false];
    }
    if (isCR) {
      return hasBP ? [true, false, false] : [false, false, false];
    }
    if (isDisc && vk <= 2) { // P1*, P2*, BDM1, BDM2
      return (hasIP && hasBP) ? [true, false, false] : [false, false, false];
    }
    if (v === 'P2') {
      return (hasBP && (hasPJ || hasPS)) ? [true, false, false] : [false, false, false];
    }
    if (v === 'P3') {
      if (hasBP) return [true, false, false];
      if (hasPJ) return [true, true, false];
      if (hasALF || hasPS) {
        const pRobust = isUn || isSi || isT1;
        return [true, true, pRobust];
      }
      if (isT1) return [true, false, true];
      return [false, false, false];
    }
    if (v === 'P4') {
      return hasIP ? [true, false, false] : [false, false, false];
    }
    if (v === 'BDM3') {
      if (!hasIP) return [false, false, false];
      return hasPJ ? [true, true, false] : [true, true, true];
    }
    if (v === 'P3*') {
      return hasIP ? [true, true, false] : [false, false, false];
    }
    if (isDisc && vk >= 4) { // P4*, BDM4
      return hasIP ? [true, false, false] : [false, false, false];
    }
    return [false, false, false];
  }

  // ─── P3 pressure ────────────────────────────────────────────────────────────
  if (p === 'P3') {
    // All discontinuous and CR without IP → NOT stable
    if ((isDisc || isCR) && !hasIP) return [false, false, false];

    if (v === 'P4') {
      return hasBP ? [true, false, false] : [true, true, false]; // TH without BP
    }
    if (v === 'P4*') {
      if (!hasIP) return [false, false, false];
      return hasBP ? [true, false, false] : [true, true, false];
    }
    if (v === 'BDM4') {
      if (!hasIP) return [false, false, false];
      return hasBP ? [true, false, false] : [true, true, false];
    }
    // Continuous Pk (any k) + BP → stable, not optimal
    if (isCont(v) && hasBP) return [true, false, false];
    // Discontinuous + IP + BP → stable, not optimal
    if ((isDisc || isCR) && hasIP && hasBP) return [true, false, false];
    return [false, false, false];
  }

  // ─── P3* pressure ───────────────────────────────────────────────────────────
  if (p === 'P3*') {
    if ((isDisc || isCR) && !hasIP) return [false, false, false];

    if (v === 'P1') {
      return (hasBP && (hasPS || hasPJ)) ? [true, false, false] : [false, false, false];
    }
    if (isCR) {
      return (hasIP && hasBP) ? [true, false, false] : [false, false, false];
    }
    if (v === 'P4') {
      if (hasPJ) return [true, true, false];
      if (isUn || isT1) return [true, true, true];
      if (isCu) return [true, true, false];
      return [true, true, false]; // singular vertex fallback
    }
    if (v === 'P4*') {
      return hasIP ? [true, true, false] : [false, false, false];
    }
    if (v === 'BDM4') {
      if (!hasIP) return [false, false, false];
      return hasPJ ? [true, true, false] : [true, true, true];
    }
    if (isCont(v) && hasBP) return [true, false, false];
    if (isDisc && hasIP && hasBP) return [true, false, false];
    return [false, false, false];
  }

  return [false, false, false];
}

/** Public entry point. Enforces: pressure-robust → optimally-convergent. */
export function validateStability(
  velocitySpace: VelocitySpace | null,
  pressureSpace: PressureSpace | null,
  extras: ExtraOption[] = [],
  meshType: MeshType = 'unstructured'
): [boolean, boolean, boolean] {
  const [stable, optimal, robust] = validateStabilityRaw(velocitySpace, pressureSpace, extras, meshType);
  return [stable, optimal || robust, robust];
}

// ── Per-card point values (from LaTeX \cardprice) ────────────────────────────

const VELOCITY_POINTS: Partial<Record<VelocitySpace, number>> = {
  P1: 4, 'P1*': 4, CR: 4, BDM1: 4, RT0: 4,
  P2: 3, 'P2*': 3, BDM2: 3,
  P3: 2, 'P3*': 2, BDM3: 2,
  P4: 1, 'P4*': 1, BDM4: 1,
};

const PRESSURE_POINTS: Partial<Record<PressureSpace, number>> = {
  P0: 1,
  P1: 2, 'P1*': 2,
  P2: 3, 'P2*': 3,
  P3: 4, 'P3*': 4,
};

const MESH_POINTS: Record<MeshType, number> = {
  type_one: 1,
  unstructured: 2,
  singular_vertex: 3,
  curved: 4,
};

const EXTRA_POINTS: Record<string, number> = {
  IP: 0, BP: -2, PJ: -1, graddiv: -1, Alfeld: -1, PS: -1, P3Bubble: -1,
};

export function getCardPoints(
  velocitySpace: VelocitySpace | null,
  pressureSpace: PressureSpace | null,
  meshType: MeshType
): { velocity: number; pressure: number; mesh: number; total: number } {
  const velocity = velocitySpace ? (VELOCITY_POINTS[velocitySpace] ?? 0) : 0;
  const pressure = pressureSpace ? (PRESSURE_POINTS[pressureSpace] ?? 0) : 0;
  const mesh = MESH_POINTS[meshType] ?? 0;
  return { velocity, pressure, mesh, total: velocity + pressure + mesh };
}

export function getStabilizationBonus(extras: string[]): number {
  return extras.reduce((sum, e) => sum + (EXTRA_POINTS[e] ?? 0), 0);
}

export function getCardBasePoints(card: { basePoints?: number; discretization?: { extras?: string[] } }): number {
  if (card.basePoints !== undefined) return card.basePoints;
  return 0;
}

export function computeScore(discretization: Discretization): Score {
  const [isStable, isOptimal, isPressureRobust] = validateStability(
    discretization.velocitySpace,
    discretization.pressureSpace,
    discretization.extras,
    discretization.meshType
  );

  const cardPts = getCardPoints(
    discretization.velocitySpace,
    discretization.pressureSpace,
    discretization.meshType
  );

  let basePoints = 0;
  let bonusPoints = 0;

  if (isStable) {
    basePoints = cardPts.total;
    if (isOptimal) bonusPoints += 2;
    if (isPressureRobust) bonusPoints += 2;
  }

  const extrasBonus = getStabilizationBonus(discretization.extras);
  bonusPoints += extrasBonus;

  const total = basePoints + bonusPoints;

  const parts = [
    isStable
      ? `Cards: ${cardPts.velocity}(vel)+${cardPts.pressure}(pres)+${cardPts.mesh}(mesh)=${cardPts.total}`
      : 'Unstable (0 pts)',
    isOptimal && isStable ? '+2 optimal' : '',
    isPressureRobust && isStable ? '+2 p-robust' : '',
    discretization.extras.length > 0
      ? `extras ${extrasBonus >= 0 ? '+' : ''}${extrasBonus}`
      : '',
  ].filter(Boolean).join('; ');

  return { basePoints, bonusPoints, total, breakdown: parts };
}

export function isValidDiscretization(discretization: Discretization): boolean {
  return (
    discretization.velocitySpace !== null &&
    discretization.velocitySpace !== undefined &&
    discretization.pressureSpace !== null &&
    discretization.pressureSpace !== undefined &&
    discretization.meshType !== null &&
    discretization.meshType !== undefined
  );
}

export function getValidationMessage(discretization: Discretization): string {
  if (!discretization.velocitySpace) return 'No velocity space selected';
  if (!discretization.pressureSpace) return 'No pressure space selected';
  if (!discretization.meshType) return 'No mesh type selected';

  const [isStable] = validateStability(
    discretization.velocitySpace,
    discretization.pressureSpace,
    discretization.extras,
    discretization.meshType
  );
  return isStable
    ? 'Valid and stable discretization'
    : `${discretization.velocitySpace}-${discretization.pressureSpace} is NOT stable with current extras`;
}
