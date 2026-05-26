1. **Optimize `pages/Home.tsx`**
   - In the `Home` component, convert the `likedIds` array into a memoized `Set` (`likedIdsSet = useMemo(() => new Set(likedIds), [likedIds])`).
   - Update the `isLiked` prop in the `WallpaperCard` render function to use `likedIdsSet.has(item.id)` instead of `likedIds.includes(item.id)`. This changes the lookup complexity inside the rendering loop from O(N) to O(1), making the total operation O(M) instead of O(N * M) where M is the number of items and N is the number of liked IDs.

2. **Optimize `pages/Saved.tsx`**
   - In the `Saved` component, update the `savedItems` `useMemo` block.
   - Convert `savedIds` into a `Set` before running the filter loop over `wallpapers`. Use `savedIdsSet.has(wp.id)` instead of `savedIds.includes(wp.id)`. This similarly improves complexity from O(N * M) to O(N).

3. **Verify the optimization works**
   - Run `npx -p typescript tsc --noEmit` to ensure type correctness.
   - Run `npx vitest run --environment jsdom` to ensure tests pass.
   - Check if any functionality is broken.

4. **Update Bolt Journal**
   - Add a journal entry to `.jules/bolt.md` documenting this performance optimization (converting array `includes` to `Set.has` inside render loops/filters) as a codebase-specific learning.

5. **Complete pre-commit steps**
   - Complete pre-commit steps to ensure proper testing, verification, review, and reflection are done.

6. **Submit PR**
   - Commit and submit using title `⚡ Bolt: [O(N) to O(1) Set Lookup for Lists]`.
