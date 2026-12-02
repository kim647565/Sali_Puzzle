type Entry = readonly [row: number, column: number, down: 0 | 1];

export const crosswordLayouts: Record<string, readonly Entry[]> = {
  "tula-kahulugan": [[3, 0, 0], [0, 3, 1], [1, 0, 0]],
  "tula-balagtas": [[4, 0, 0], [0, 0, 1], [0, 4, 1]],
  "tula-sukat-tugma": [[0, 0, 0], [0, 4, 1], [2, 0, 0]],
  "tula-anyo": [[1, 0, 0], [0, 1, 1], [0, 4, 1]],
  "tula-kariktan": [[1, 0, 0], [0, 1, 1], [0, 6, 1]],
  "tula-pagsusuri": [[3, 0, 0], [0, 3, 1], [1, 5, 1]],
  "tula-talinghaga": [[5, 0, 0], [0, 2, 1], [2, 7, 1]],
  "tula-paghahanda": [[4, 0, 0], [0, 1, 1], [0, 4, 1]],
  "tula-burador": [[1, 0, 0], [0, 1, 1], [0, 3, 1]],
  "tula-rebisyon": [[0, 0, 0], [0, 2, 1], [3, 2, 0]],
};
