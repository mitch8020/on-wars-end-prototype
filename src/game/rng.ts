// Mulberry32 — small, fast, deterministic seeded PRNG.
// Never use Math.random() inside src/game/.

export type Rng = {
  next: () => number // [0,1)
  int: (maxExclusive: number) => number
  pick: <T>(arr: readonly T[]) => T
  shuffle: <T>(arr: readonly T[]) => T[]
  state: () => number
}

export function makeRng(seed: number): Rng {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (m: number) => Math.floor(next() * m)
  const pick = <T>(arr: readonly T[]) => {
    if (arr.length === 0) throw new Error('Cannot pick from an empty array.')
    return arr[int(arr.length)]
  }
  const shuffle = <T>(arr: readonly T[]) => {
    const a = arr.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = int(i + 1)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  return { next, int, pick, shuffle, state: () => s }
}
