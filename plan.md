1. **Define module-level constants for skeleton items**
   - Update `components/Skeleton.tsx` to export referentially stable arrays for skeleton items: `SKELETON_ITEMS_3`, `SKELETON_ITEMS_10`, and `SKELETON_ITEMS_15`.
2. **Replace inline arrays with referentially stable arrays**
   - In `components/Skeleton.tsx`, replace `Array.from({ length: 15 }).map((_, i) => ({ id: i }))` with `SKELETON_ITEMS_15`.
   - In `pages/Home.tsx`, import `SKELETON_ITEMS_10` and replace the inline array.
   - In `pages/Explore.tsx`, import `SKELETON_ITEMS_10` and replace the inline array.
   - In `pages/Profile.tsx`, import `SKELETON_ITEMS_3` and replace the inline array.
3. **Verify tests and type checks**
   - Run `npx vitest run --environment jsdom` to ensure no tests are broken.
   - Run `npx -p typescript tsc --noEmit` to verify type safety.
4. **Log the findings in the Bolt journal**
   - Append the learning to `.jules/bolt.md`.
5. **Complete pre-commit steps**
   - Complete pre-commit steps to ensure proper testing, verification, review, and reflection are done.
6. **Submit PR**
   - Create a Pull Request named '⚡ Bolt: Use referentially stable skeleton arrays to prevent Masonry layout recalculations'.
