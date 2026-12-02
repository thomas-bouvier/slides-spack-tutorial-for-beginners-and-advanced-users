import {
  transformerNotationDiff,
  transformerNotationHighlight,
  // ...
} from "@shikijs/transformers";

import { defineShikiSetup } from "@slidev/types";

export default defineShikiSetup(() => {
  return {
    // themes: {
    //   dark: 'min-dark',
    //   light: 'min-light',
    // },
    transformers: [transformerNotationDiff(), transformerNotationHighlight()],
  };
});
