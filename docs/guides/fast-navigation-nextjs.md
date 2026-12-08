# Fast navigation in a Next.js App Router app

How to make every navigation instant (the first visit to a screen included) in a React app built on the Next.js App Router, with TanStack Query for data, a hosted auth provider (cookie session) and serverless hosting. The goal is for a click to feel like a single-page app:

- the screen changes immediately, and no request for the page goes to the server on the click;
- data already in the cache shows at once;
- on the first visit to a screen, the screen shows its skeleton during a single API call for its data.

The recipe is the same in every repo with this stack. Apply all of it: each piece covers a different gap, and leaving one out brings back the delay.

## How App Router navigation works

- A click on `<Link>` does not load HTML. The router asks the server for the **RSC payload** of the target route (a request with the `RSC: 1` header or a `?_rsc=` query) and renders it on the client.
- The payload is kept in the **client router cache**. If a fresh entry exists, the click uses it and does not go to the server.
- How long an entry stays fresh is set by `experimental.staleTimes`:
  - `dynamic` covers routes that read request data (cookies, headers, `searchParams`) and anything behind a `loading.js` boundary. **Its default is 0 since Next 15**: without it, every click goes back to the server, even to a screen you just left.
  - `static` covers fully static routes. Its default is 5 minutes.
- **Prefetching** fills the cache before the click:
  - `<Link>` prefetches only links that are **visible in the viewport**. Links in a hidden sidebar, a closed menu or below the fold are not prefetched.
  - If the route has a `loading.js`, the default prefetch stops at that boundary: you get the skeleton, not the page. `<Link prefetch={true}>` or `router.prefetch(href, { kind: 'full' })` prefetches the full route.
  - **Prefetching only runs in production builds** (`next build` + `next start`, or the deployed site). In `next dev` there is none.
- The time a click costs, when it misses the cache:
  - a round trip to the serverless function;
  - plus session validation in the middleware or proxy;
  - plus any database queries made while rendering the page;
  - plus, if the page reads cookies, a dynamic render on every visit.

  With serverless hosting and a remote database this is easily 1–2 s.

## The ingredients, in order of impact

### 1. Set `staleTimes`

```ts
// next.config.ts
experimental: {
  staleTimes: { dynamic: 600, static: 600 }, // seconds
},
```

This is what makes going back to a visited screen instant. Never remove it. Guard it with a unit test that reads the config, and explain it in a comment that links to this guide.

### 2. Keep the route shell static

The layout and pages of the app's screens must not read cookies, the session, headers, `params` or `searchParams`. Any of these makes the route dynamic, so every visit renders on the server. In practice:

- **The layout** renders a client shell (a `'use client'` component) with the navigation and the query client provider. It does no session lookup.
- **Each page**:
  - exports `metadata` and renders one `'use client'` screen component;
  - wraps that component in `<Suspense>` if it uses `useSearchParams()`;
  - for dynamic segments (`[id]`), exports `generateStaticParams() { return []; }`, so each id is rendered once and then served as static.
- **Access control** moves out of the render:
  - the middleware or proxy redirects to the sign-in page when there is no session;
  - every API route checks the session and the role, and returns 401 or 403;
  - the client turns 401 into a redirect to sign in, and 403 into a no-access screen.

Guard this with a unit test that scans the route files and fails if any of them imports `cookies`, `headers` or the session helpers, or reads `params`/`searchParams`.

### 3. Client screens with TanStack Query and one API route per screen

- Each screen fetches its data from **one GET route** (for example `/api/<screen>`), which validates its input (Zod), checks access and calls a server-only view function.
- On the client, a single registry maps each screen to its query key and path, and a `useView(def)` hook wraps `useQuery`. Screens never call `fetch` directly.
- Query client defaults:
  - `staleTime` around 5 minutes, so data in the cache is shown without refetching;
  - `gcTime` around 30 minutes;
  - `refetchOnWindowFocus` on.
- For parameters that change in place (date, filter, search), use `placeholderData: keepPreviousData`, so the old data stays on screen instead of a skeleton.
- Writes are server actions that return a result object (no `revalidatePath`, no `redirect`). The client hook that calls them invalidates the query cache on success and navigates itself.
- Never compute "today" or any time-dependent value in prerendered markup: it would be frozen at build time. Take it from the API response or compute it on the client.

### 4. Preload every main page when the app starts

`staleTimes` only helps on the second visit, and `<Link>` prefetching misses links that are not visible. To make the **first** visit instant, preload the full page of every main section from the client shell once the app has rendered:

```ts
export function usePreloadSections() {
  const router = useRouter();
  useEffect(() => {
    const preload = () => {
      // The full page, not just up to loading.js.
      for (const href of SECTION_HREFS) router.prefetch(href, { kind: 'full' });
    };
    let cancel = whenIdle(preload); // requestIdleCallback, with a setTimeout fallback
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      cancel();
      cancel = whenIdle(preload);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancel();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [router]);
}
```

- **Call it once**, from a small component rendered in the shell.
- **Keep a single list of sections** in a plain module, used by both the navigation and the preload, so the two cannot drift apart.
- **Run it when idle**, so it does not compete with the screen being shown.
- **Repeat it when the app comes back to the foreground.** This matters for installed PWAs, which stay open for days. The router skips pages that are still fresh (younger than `staleTimes`).
- **Preload pages, not data.**
  - The pages are prerendered static shells: prefetching them does no database work.
  - Preloading every screen's data would cost one API call (a serverless invocation plus database queries) per section on every app open, mostly for screens nobody visits, and that data would go stale before it is seen.
  - Each screen fetches its own data when visited, behind its skeleton, or earlier on hover (next section).
- **Detail screens** (`/things/[id]`) are not preloaded.

### 5. `<Link prefetch={true}>` and data on hover on the navigation

- **`prefetch={true}` on the navigation links.** Once a page in the cache has expired, the link prefetches the full route again when it becomes visible or is hovered.
- **Start each section's data on intent.** On `onPointerEnter`, `onFocus` and `onTouchStart`, call `prefetchQuery` with the section's default query (today's date, the default filter, the first page).
  - On desktop, the time between hover and click often covers the whole fetch, so the screen opens with its data.
  - On a phone, touch starts the fetch about 100 ms before the click.
  - Data still fresh in the cache is not fetched again.

### 6. Skeletons, not blank screens

- **Each screen shows its own skeleton** while its query is loading, inside the screen's frame (title, navigation). One shared component handles the loading, error and empty states. This is what the user sees on the first visit to a screen.
- **Keep a `loading.js` with a skeleton** for the app's route group, for the rare case when a page does go to the server (the preload has not finished, or a page that is not preloaded). With the preload in place it should almost never show.

### 7. Keep the middleware or proxy light

It runs on every request, prefetches included.

- **Validate the session locally.** Use the JWT claims (`getClaims()`-style, with asymmetric signing keys) instead of a call to the auth server (`getUser()`-style).
- **Return 401 JSON for API requests without a session**, not a redirect to the sign-in page. A redirect makes the client parse HTML as JSON.
- **Skip static assets** in its matcher.

### 8. Put the functions next to the database

The data of each screen's first visit still pays one round trip to its API route and from there to the database: that is how long its skeleton shows. Deploy the serverless functions in the same region as the database.

## Checklist for a repo

- [ ] `experimental.staleTimes` with `dynamic` and `static` ≥ 300, guarded by a unit test.
- [ ] The app's layout, pages and `loading` files read no cookies, session, headers, `params` or `searchParams`; guarded by a unit test.
- [ ] Each page renders a `'use client'` screen. `useSearchParams()` sits inside `<Suspense>`. `[id]` pages have `generateStaticParams() { return []; }`.
- [ ] One GET API route per screen; a screen→query registry; `useView` on the client; `staleTime` ~5 min.
- [ ] Server actions return a result object; the client invalidates the cache and navigates.
- [ ] A single list of main sections; `usePreloadSections()` in the shell (full route prefetch of every section, idle, repeated on `visibilitychange`, no data).
- [ ] `<Link prefetch={true}>` on the navigation links, and each section's data prefetched on hover, focus and touch.
- [ ] A skeleton in each screen and in `loading.js`.
- [ ] The middleware validates claims locally, returns 401 JSON for `/api`, and skips static files.
- [ ] Functions and database in the same region.
- [ ] The navigation e2e test below passes in both projects.

## Prove it test-first

Write the tests before the change and watch them fail. A navigation that "feels fast" on a developer's machine, with the server a few milliseconds away, proves nothing.

### Unit tests (fast, run in every check)

- **Config guard.** Import `next.config` and assert `staleTimes.dynamic` and `staleTimes.static` are ≥ 300.
- **Static shell guard.** Scan every `page`, `layout` and `loading` file in the app's route group. Fail on imports of `next/headers`, of the session helpers, or of the server Supabase client, and on uses of `params` or `searchParams`.
- **Preload hook.** A component test that renders the hook with a mocked `useRouter().prefetch` and a stubbed `fetch`. It asserts that:
  - every section is prefetched with `{ kind: 'full' }`;
  - no data is fetched;
  - on `visibilitychange` the route prefetch repeats.

### Browser tests (Playwright, a separate config and script)

- **Two projects, two servers.**
  - `dev`: `next dev` on one port.
  - `prod`: `next build && next start` on another port. Give it a generous `webServer.timeout`, because it includes the build.

  Run without auth or database env vars, so the middleware lets requests through. The test mocks the API.
- **Mock every `/api` route** with `page.route` and small fixtures shaped like the real responses.
- **Delay the RSC requests** by about 1.5 s with `page.route` (`RSC: 1` header or `?_rsc=`): that stands in for production latency, so a cache miss is obvious on any machine. Leave `/_next/static` alone. To test the first visit, delay the `/api` responses too, so the skeleton shows.
- **Log every RSC request** together with whether it was a prefetch (`next-router-prefetch` or `next-router-segment-prefetch` header).
- **Log the `/api` requests** too, to check what loads at startup.
- **Assertions after each click:**
  - the screen shows in under ~500 ms;
  - no non-prefetch RSC request was made for that path;
  - when going back to a visited screen, its data is there and no skeleton is visible;
  - on a first visit, the screen's heading or its skeleton is visible, and its heading appears once the data arrives.
- **Wait for the page content.** Next fetches each route's tree (`next-router-segment-prefetch: /_tree`) before its content, and runs only a few prefetches at a time. Count a section as preloaded only when a content request for it has finished, not the tree.
- **Self-check:** before the click, assert that the log has seen at least one RSC request. Otherwise an empty log could just mean the detection is broken.
- **Scenarios:**
  - **Going back to a visited screen:** open A, go to B, go to C, then click B. Do it again with the screen the app was opened on.
  - **First visit to each section:** open the app and wait (`expect.poll`) until every section's page content has finished loading. Check that only the shell's and the current screen's data were requested, then click each section for the first time.
  - **Phone:** with a mobile device profile, open a section that sits inside a closed menu. This proves that links that are not visible get preloaded too.

## Limits in development

- **`next dev` does not prefetch.** The first visit to a screen renders on the dev server, and then the screen fetches its data. Skip the first-visit tests in the `dev` project and give that reason.
- **`next dev` does not keep the page the browser loaded (the hydrated entry) in the router cache.** Going back to the screen the app was opened on costs one request in dev only. Skip that test in `dev` too.
- **Only one `next dev` per folder.** Stop your own dev server before running the navigation tests.
- The rest (going back to screens reached by clicking) must be instant in dev as well. If it isn't, `staleTimes` is missing.

## Common mistakes

- **Removing `staleTimes`** because "Next caches by default". It does not, for dynamic routes or routes behind `loading.js`.
- **Reading cookies in the root or app layout** (to show the user's name, check a role, pick a theme). One `cookies()` call makes every screen dynamic. Fetch that data on the client from an API route instead.
- **Relying on `<Link>` prefetching alone.** Hidden links (a mobile menu, a collapsed sidebar) and links below the fold are never prefetched.
- **Preloading every screen's data at startup.** It costs an API call per section on every app open, for screens nobody may visit, and the data goes stale before it is seen. Preload pages; fetch data on the visit or on hover.
- **Expecting full prefetching from a bare `<Link>` when `loading.js` exists.** You get the skeleton, not the page. Use `prefetch={true}` or `kind: 'full'`.
- **Testing speed in dev only, or only against a local server.** Prefetching does not exist in dev, and a local server hides latency. Test both projects, with delayed responses.
- **Calling `revalidatePath` or `redirect` in server actions.** That forces a server round trip and throws away the client cache. Return a result, invalidate the query cache and navigate on the client.
- **Redirecting API requests to the sign-in page.** Return 401 JSON instead.
- **Freezing dates at build time** by computing "today" in prerendered markup.
- **Creating the query client at module level.** Create it per mount of the shell (`useState(makeQueryClient)`), so signing out drops the cached data.

## Cost of preloading

- Each time the app opens (and when it returns to the foreground with expired pages), it makes a few requests per main section for its page. The pages are prerendered, so these requests do no database work.
- Data costs one API call per screen actually visited, or hovered, and nothing while it is fresh in the cache.
