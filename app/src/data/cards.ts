/**
 * Complete card database for FEStokes Repair Game
 * Maps all cards from the PNG assets and game rules
 */

import type { Card } from '../types';

/**
 * Velocity space cards
 */
const velocityCards: Card[] = [
  {
    id: 'Ponevel',
    category: 'velocity',
    name: 'P1 Continuous',
    description: 'P1 continuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Ponevel.png',
    discretization: { velocitySpace: 'P1' },
    basePoints: 4,
  },
  {
    id: 'Ponedvel',
    category: 'velocity',
    name: 'P1 Discontinuous',
    description: 'P1* discontinuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Ponedvel.png',
    discretization: { velocitySpace: 'P1*' },
    basePoints: 4,
  },
  {
    id: 'Ptwovel',
    category: 'velocity',
    name: 'P2 Continuous',
    description: 'P2 continuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Ptwovel.png',
    discretization: { velocitySpace: 'P2' },
    basePoints: 3,
  },
  {
    id: 'Ptwodvel',
    category: 'velocity',
    name: 'P2 Discontinuous',
    description: 'P2* discontinuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Ptwodvel.png',
    discretization: { velocitySpace: 'P2*' },
    basePoints: 3,
  },
  {
    id: 'Pthreevel',
    category: 'velocity',
    name: 'P3 Continuous',
    description: 'P3 continuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Pthreevel.png',
    discretization: { velocitySpace: 'P3' },
    basePoints: 2,
  },
  {
    id: 'Pthreedvel',
    category: 'velocity',
    name: 'P3 Discontinuous',
    description: 'P3* discontinuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Pthreedvel.png',
    discretization: { velocitySpace: 'P3*' },
    basePoints: 2,
  },
  {
    id: 'Pfourvel',
    category: 'velocity',
    name: 'P4 Continuous',
    description: 'P4 continuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Pfourvel.png',
    discretization: { velocitySpace: 'P4' },
    basePoints: 1,
  },
  {
    id: 'Pfourdvel',
    category: 'velocity',
    name: 'P4 Discontinuous',
    description: 'P4* discontinuous velocity space',
    imageUrl: '/cards_png_mini_first/velocity/Pfourdvel.png',
    discretization: { velocitySpace: 'P4*' },
    basePoints: 1,
  },
  {
    id: 'CRvel',
    category: 'velocity',
    name: 'Crouzeix-Raviart',
    description: 'CR non-conforming velocity space',
    imageUrl: '/cards_png_mini_first/velocity/CRvel.png',
    discretization: { velocitySpace: 'CR' },
    basePoints: 4,
  },
  {
    id: 'BDMonevel',
    category: 'velocity',
    name: 'BDM1',
    description: 'BDM1 H(div) conforming space',
    imageUrl: '/cards_png_mini_first/velocity/BDMonevel.png',
    discretization: { velocitySpace: 'BDM1' },
    basePoints: 4,
  },
  {
    id: 'BDMtwovel',
    category: 'velocity',
    name: 'BDM2',
    description: 'BDM2 H(div) conforming space',
    imageUrl: '/cards_png_mini_first/velocity/BDMtwovel.png',
    discretization: { velocitySpace: 'BDM2' },
    basePoints: 3,
  },
  {
    id: 'BDMthreevel',
    category: 'velocity',
    name: 'BDM3',
    description: 'BDM3 H(div) conforming space',
    imageUrl: '/cards_png_mini_first/velocity/BDMthreevel.png',
    discretization: { velocitySpace: 'BDM3' },
    basePoints: 2,
  },
  {
    id: 'BDMfourvel',
    category: 'velocity',
    name: 'BDM4',
    description: 'BDM4 H(div) conforming space',
    imageUrl: '/cards_png_mini_first/velocity/BDMfourvel.png',
    discretization: { velocitySpace: 'BDM4' },
    basePoints: 1,
  },
  {
    id: 'emptyvel',
    category: 'velocity',
    name: 'Empty Velocity',
    description: 'No velocity selection',
    imageUrl: '/cards_png_mini_first/velocity/emptyvel.png',
    basePoints: 0,
  },
];

/**
 * Pressure space cards
 */
const pressureCards: Card[] = [
  {
    id: 'Pzeropressure',
    category: 'pressure',
    name: 'P0 Discontinuous',
    description: 'P0 discontinuous pressure space',
    imageUrl: '/cards_png_mini_first/pressure/Pzeropressure.png',
    discretization: { pressureSpace: 'P0' },
    basePoints: 1,
  },
  {
    id: 'Ponepressure',
    category: 'pressure',
    name: 'P1 Continuous',
    description: 'P1 continuous pressure space',
    imageUrl: '/cards_png_mini_first/pressure/Ponepressure.png',
    discretization: { pressureSpace: 'P1' },
    basePoints: 2,
  },
  {
    id: 'Ptwopressure',
    category: 'pressure',
    name: 'P2 Continuous',
    description: 'P2 continuous pressure space',
    imageUrl: '/cards_png_mini_first/pressure/Ptwopressure.png',
    discretization: { pressureSpace: 'P2' },
    basePoints: 3,
  },
  {
    id: 'Pthreepressure',
    category: 'pressure',
    name: 'P3 Continuous',
    description: 'P3 continuous pressure space',
    imageUrl: '/cards_png_mini_first/pressure/Pthreepressure.png',
    discretization: { pressureSpace: 'P3' },
    basePoints: 4,
  },
  {
    id: 'Ponedpressure',
    category: 'pressure',
    name: 'P1 Discontinuous',
    description: 'P1* discontinuous pressure space',
    imageUrl: '/cards_png_mini_first/pressure/Ponedpressure.png',
    discretization: { pressureSpace: 'P1*' },
    basePoints: 2,
  },
  {
    id: 'Ptwodpressure',
    category: 'pressure',
    name: 'P2 Discontinuous',
    description: 'P2* discontinuous pressure space',
    imageUrl: '/cards_png_mini_first/pressure/Ptwodpressure.png',
    discretization: { pressureSpace: 'P2*' },
    basePoints: 3,
  },
  {
    id: 'Pthreedpressure',
    category: 'pressure',
    name: 'P3 Discontinuous',
    description: 'P3* discontinuous pressure space',
    imageUrl: '/cards_png_mini_first/pressure/Pthreedpressure.png',
    discretization: { pressureSpace: 'P3*' },
    basePoints: 4,
  },
  {
    id: 'emptypressure',
    category: 'pressure',
    name: 'Empty Pressure',
    description: 'No pressure selection',
    imageUrl: '/cards_png_mini_first/pressure/emptypressure.png',
  },
];

/**
 * Mesh type cards
 */
const meshCards: Card[] = [
  {
    id: 'stdmesh',
    category: 'mesh',
    name: 'Standard Mesh',
    description: 'Unstructured standard mesh',
    imageUrl: '/cards_png_mini_first/mesh/stdmesh.png',
    discretization: { meshType: 'unstructured' },
    basePoints: 2,
  },
  {
    id: 'typeonemesh',
    category: 'mesh',
    name: 'Type-One Mesh',
    description: 'Type-one structured mesh',
    imageUrl: '/cards_png_mini_first/mesh/typeonemesh.png',
    discretization: { meshType: 'type_one' },
    basePoints: 1,
  },
  {
    id: 'crisscross',
    category: 'mesh',
    name: 'Singular Vertex Mesh',
    description: 'Criss-cross singular vertex mesh',
    imageUrl: '/cards_png_mini_first/mesh/crisscross.png',
    discretization: { meshType: 'singular_vertex' },
    basePoints: 3,
  },
  {
    id: 'curvedmesh',
    category: 'mesh',
    name: 'Curved Mesh',
    description: 'Curved element mesh',
    imageUrl: '/cards_png_mini_first/mesh/curvedmesh.png',
    discretization: { meshType: 'curved' },
    basePoints: 4,
  },
  {
    id: 'emptymesh',
    category: 'mesh',
    name: 'Empty Mesh',
    description: 'No mesh selection',
    imageUrl: '/cards_png_mini_first/mesh/emptymesh.png',
  },
];

/**
 * Extra/stabilization cards
 */
const extraCards: Card[] = [
  {
    id: 'ipdg',
    category: 'extra',
    name: 'Interior Penalty DG',
    description: 'Interior penalty discontinuous Galerkin stabilization',
    imageUrl: '/cards_png_mini_first/extra/ipdg.png',
    discretization: { extras: ['IP'] },
    basePoints: 0,
  },
  {
    id: 'psmesh',
    category: 'extra',
    name: 'Powell-Sabin Mesh',
    description: 'Powell-Sabin mesh refinement',
    imageUrl: '/cards_png_mini_first/extra/psmesh.png',
    discretization: { extras: ['PS'] },
    basePoints: -1,
  },
  {
    id: 'bp',
    category: 'extra',
    name: 'Brezzi-Pitkäranta',
    description: 'Brezzi-Pitkäranta stabilization',
    imageUrl: '/cards_png_mini_first/extra/bp.png',
    discretization: { extras: ['BP'] },
    basePoints: -2,
  },
  {
    id: 'pj',
    category: 'extra',
    name: 'Pressure Jump',
    description: 'Pressure jump stabilization',
    imageUrl: '/cards_png_mini_first/extra/pj.png',
    discretization: { extras: ['PJ'] },
    basePoints: -1,
  },
  {
    id: 'alfeldsplit',
    category: 'extra',
    name: 'Alfeld Split',
    description: 'Alfeld mesh split',
    imageUrl: '/cards_png_mini_first/extra/alfeldsplit.png',
    discretization: { extras: ['Alfeld'] },
    basePoints: -1,
  },
  {
    id: 'Pthreebubble',
    category: 'extra',
    name: 'P3 Bubble',
    description: 'P3 bubble enrichment',
    imageUrl: '/cards_png_mini_first/extra/Pthreebubble.png',
    discretization: { extras: ['P3Bubble'] },
    basePoints: -1,
  },
  {
    id: 'emptyextra',
    category: 'extra',
    name: 'Empty Extra',
    description: 'No extra stabilization',
    imageUrl: '/cards_png_mini_first/extra/emptyextra.png',
  },
];

/**
 * Standard background/special cards
 */
const stdCards: Card[] = [
  {
    id: 'titlecard',
    category: 'std',
    name: 'Title Card',
    description: 'Game title card',
    imageUrl: '/cards_png_mini_first/std/titlecard.png',
  },
  {
    id: 'stdbgpic',
    category: 'std',
    name: 'Standard Background',
    description: 'Standard background',
    imageUrl: '/cards_png_mini_first/std/stdbgpic.png',
  },
  {
    id: 'stablebgpic',
    category: 'std',
    name: 'Stable Background',
    description: 'Stable combination background',
    imageUrl: '/cards_png_mini_first/std/stablebgpic.png',
  },
  {
    id: 'unstablebgpic',
    category: 'std',
    name: 'Unstable Background',
    description: 'Unstable combination background',
    imageUrl: '/cards_png_mini_first/std/unstablebgpic.png',
  },
];

/**
 * Reward cards
 */
const rewardCards: Card[] = [
  {
    id: 'pr',
    category: 'reward',
    name: 'Pressure Robustness',
    description: '+2 points for pressure robust discretization',
    imageUrl: '/cards_png_mini_first/reward/pr.png',
    isReward: true,
  },
  {
    id: 'oc',
    category: 'reward',
    name: 'Optimal Convergence',
    description: '+2 points for optimal convergence rates',
    imageUrl: '/cards_png_mini_first/reward/oc.png',
    isReward: true,
  },
];

/**
 * Complete card deck - cards that appear in the playable deck
 * Note: 
 *   - Reward cards NOT in deck (awarded as bonuses)
 *   - Mesh cards NOT in deck (used only to initialize stacks)
 *   - Only velocity, pressure, and stabilization cards are playable
 */
export const playableDeck: Card[] = [
  ...velocityCards.filter(c => c.id !== 'emptyvel'),
  ...pressureCards.filter(c => c.id !== 'emptypressure'),
  ...extraCards.filter(c => c.id !== 'emptyextra'),
];

/**
 * Mesh cards - used to initialize stacks, not drawn from deck
 */
export { velocityCards, pressureCards, extraCards, meshCards, rewardCards };

/**
 * All cards including empty/background cards
 */
export const allCards: Card[] = [
  ...velocityCards,
  ...pressureCards,
  ...meshCards,
  ...extraCards,
  ...stdCards,
  ...rewardCards,
];

/**
 * Get card by ID
 */
export function getCard(id: string): Card | undefined {
  return allCards.find(c => c.id === id);
}

/**
 * Get cards by category
 */
export function getCardsByCategory(category: string): Card[] {
  return allCards.filter(c => c.category === category);
}
