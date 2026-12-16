## Critical: CMS frontend project structure

Use this structure for the Conyet CMS frontend. `(cms)` and `(auth)` are Next.js route groups and do not change URLs; `(cms)/page.tsx` serves `/`. Names beginning with `_` are private folders and do not create routes.

```text
public/                         Static assets
src/
├── app/
│   ├── (cms)/
│   │   ├── layout.tsx            Shared CMS shell (sidebar and header)
│   │   ├── page.tsx              Overview route (/)
│   │   ├── _sections/            Overview sections, when needed
│   │   ├── products/             Product routes and local _components
│   │   └── orders/               Order routes and local _components
│   ├── (auth)/                   CMS auth routes, when API is available
│   ├── layout.tsx                Root providers and metadata
│   └── globals.css              Global styles and theme tokens
├── components/
│   ├── ui/                       Shared shadcn UI primitives and animated icons
│   └── *.tsx                     Shared CMS components
├── config/                       Shared app settings, when needed
├── hooks/                        Reusable hooks, when needed
├── lib/                          API functions and utilities
└── navigation/                   Shared navigation definitions
```

### Placement rules (follow these before adding files)

1. Put each page-level section in that page's `_sections/` folder when the page needs distinct sections. Keep `page.tsx` focused on composing them.
2. Put a component used by only one page in that page's `_components/` folder. For example, a product-only table belongs in `products/_components/product-table.tsx`.
3. **When another page needs a page-only component, move it to `src/components/` and update every import.** Do not duplicate it or promote it before it is actually shared.
4. Add `_sections/` and `_components/` to other route folders as needed. Keep shared UI primitives in `src/components/ui/`; keep route-specific UI close to its route.

## Component library (important)

Use a shadcn component whenever shadcn supports the required UI control, including checkboxes. Check the shadcn registry before building a custom control or using a native control directly. If shadcn does not support a needed control, ask the user to approve an alternative before implementing it. Do not choose an alternative independently.

## Color classes (important)

Define project colors as named Tailwind theme tokens in `src/app/globals.css` and use their utility classes in components. Reuse an existing color token when a new shade is nearly the same. Name any new color by its general color or role, never by a page or component. Never put literal color values in JSX, TSX, or Tailwind arbitrary color utilities such as `dark:bg-[#11241a]`. Opacity modifiers like `bg-primary/15` and `dark:bg-background/90` are fine. Keep distinct third-party logo colors as named tokens too.

## Icons

Use Lucide Animated icons from `src/components/ui/` for interface icons. Add new icons with Bun and the `@lucide-animated` shadcn registry. If a new shadcn component brings in `lucide-react`, replace that icon with its Lucide Animated version. Keep product logos as their own brand artwork.

## Commit message format

Use a single line in the form `[ACTION] short description`. Write the action in uppercase brackets, then a space and a concise description. Use actions such as `CREATE`, `UPDATE`, `FIX`, `REFACTOR`, or `REMOVE` as appropriate. Do not use Conventional Commit prefixes such as `feat:` or `fix:`.

Examples:

- `[CREATE] auth features`
- `[FIX] minor product list error`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Validation

Always use Zod schemas for runtime data validation throughout the entire project, including forms, API request bodies, query and route parameters, environment variables, and external data. Reuse shared schemas where the rules are identical and infer TypeScript types from them. Use `zodResolver` for React Hook Form and `parse` or `safeParse` at other validation boundaries. Put custom validation rules in Zod refinements rather than standalone manual checks. HTML input constraints may assist input entry but must not replace Zod validation. Keep server-side validation even when the client validates the same data.

## Button loading states

Use common, concise action labels for buttons, such as `Add`, `Edit`, `Delete`, and `Save Changes`. Do not append module or item names when the surrounding context already identifies them; use `Add`, not `Add Question`.

When a button is loading, show only a spinning loader. Hide its visible label and other icons until loading finishes. Keep the button disabled while loading and provide an accessible name and `aria-busy`. Use the shared button loading prop consistently for async actions.

## CMS page alignment

Always align module page containers, headings, and main sections to the left edge of the CMS content area, using the shared layout padding. Do not center page containers with `mx-auto` or equivalent styles. Width limits are allowed, but keep those containers left-aligned. Save Changes buttons must always align to the far right of the full-width action bar, respecting the shared layout padding.

## Button cursors

All buttons must use `cursor-pointer`, including shared button variants, icon buttons, and custom button controls. Preserve disabled and loading interaction guards.

## Corner radius

Keep CMS corners subtle and squared-off. Use the shared radius tokens (6px base) for cards, inputs, buttons, and panels. Avoid oversized rounded corners or pill shapes for standard controls.

## Empty states

Use the shared `<Empty />` component for empty module lists. Keep its common default title (`No data yet`) and description (`Add an item to get started.`); do not write module-specific empty-state copy.
