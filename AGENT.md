# LoopJammer - Agent Development Guide

## Commands

- **Dev**: `npm run dev`
- **Build**: `npm run build`
- **Lint**: `npm run lint`
- **Type Check**: `npx tsc --noEmit`

## Architecture

- **Next.js 15** App Router project with React 19
- **Frontend**: Tailwind CSS + shadcn/ui components
- **Audio**: Tone.js for audio processing and loop creation
- **State**: React hooks in `src/hooks/`
- **UI**: Radix UI + custom components in `src/components/ui/`

## Code Style

- **Imports**: Use `@/` alias for src paths
- **Components**: React Server Components default, "use client" for interactivity
- **Styling**: Tailwind classes with `cn()` utility for conditional classes
- **Types**: Strict TypeScript, use proper typing
- **Naming**: camelCase for variables/functions, PascalCase for components
- **Icons**: Tabler Icons (`@tabler/icons-react`) and Lucide React
- **File Structure**: Components in `src/components/`, utilities in `src/lib/`
