/* The face the reader gave in stage 7 (or the example face it used), for the stages after it.
   It stays in this page's memory: nothing here stores it or sends it anywhere.

     you.face      null, or { coords, normalized, example }: its coordinates and its normalized
                   picture (see faces.js), and the person of an example face (null: the reader)
     lookalikesOf  the people with a Wikipedia photo who are nearest a face */
export const you = { face: null };

/* The `count` people most like the face ([{ index, person, distance }], nearest first), among
   those with a Wikipedia photo. An example face is a celebrity's own photo, so the celebrity is
   left out: nobody is their own look-alike. */
export function lookalikesOf(faces, { coords, example }, count) {
  return faces.nearest(coords, count + 1, { wikiOnly: true })
    .filter(({ person }) => person !== example)
    .slice(0, count);
}
