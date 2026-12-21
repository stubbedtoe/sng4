import type { Html, HtmlBuilder } from 'foldkit/html'

import type { Message } from '../message'

// Shared GLITCH.SYS primitives: every interactive surface in the app is
// composed from these so the design tokens in design/DESIGN.md stay
// centralised in one place instead of repeated class strings per view.

// BUTTON

export type ButtonTone = 'primary' | 'dark' | 'outline' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'chip'

const BUTTON_TONE_CLASS: Record<ButtonTone, string> = {
  primary: 'bg-primary text-white',
  dark: 'bg-inverse text-ink-inverse',
  outline: 'bg-panel text-ink',
  danger: 'bg-danger text-white',
}

const BUTTON_SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'h-9 px-6',
  md: 'h-12 px-6',
  lg: 'h-14 px-6',
  // Square icon-only control (zoom, reorder, remove).
  icon: 'size-9 px-0',
  // Fills a grid cell for dense multi-choice rows (colour/fabric counts),
  // where the fixed px-6 button padding would overflow a narrow sidebar.
  chip: 'h-9 w-full px-2',
}

const BUTTON_BASE_CLASS =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none border-2 border-stroke font-display text-pixel uppercase shadow-brutal outline-hidden transition-[box-shadow] duration-100 hover:shadow-brutal-lg active:shadow-brutal-sm focus-visible:border-[3px] disabled:pointer-events-none disabled:opacity-40'

// Button tone/size combination used throughout the app. `dark` doubles as
// the "selected" look for toggle-style button groups (palette mode, fabric
// count, ...), matching the filled tone DESIGN.md uses for pressed/active
// controls.
export const buttonClass = (
  tone: ButtonTone,
  size: ButtonSize = 'md',
): string =>
  `${BUTTON_BASE_CLASS} ${BUTTON_TONE_CLASS[tone]} ${BUTTON_SIZE_CLASS[size]}`

export const selectableButtonClass = (
  isSelected: boolean,
  size: ButtonSize = 'md',
): string => buttonClass(isSelected ? 'dark' : 'outline', size)

// FIELD LABEL + INPUT

export const fieldLabelView = (h: HtmlBuilder<Message>, text: string): Html =>
  h.span([h.Class('text-label text-muted uppercase')], [text])

// `widthClass` is threaded through rather than appended after a default
// `w-full`, so a caller needing a narrower field never stacks two
// width utilities at equal Tailwind specificity.
export const inputClass = (widthClass = 'w-full'): string =>
  `h-13 ${widthClass} rounded-none border-2 border-stroke bg-panel px-4 font-mono text-body text-ink caret-secondary outline-hidden transition-[box-shadow,border-width] duration-100 placeholder:text-muted focus-visible:border-[3px] focus-visible:shadow-brutal disabled:cursor-not-allowed disabled:opacity-40`

// SECTION HEADER

// The CONTROLS reference screenshot pairs every section title with a rule
// that fills the remaining width (BUTTONS ─────, SELECTION ─────, ...).
export const sectionHeaderView = (
  h: HtmlBuilder<Message>,
  title: string,
): Html =>
  h.div(
    [h.Class('flex items-center gap-3')],
    [
      h.h2(
        [h.Class('whitespace-nowrap font-display text-h2 text-ink')],
        [title],
      ),
      h.div([h.Class('h-0.5 flex-1 bg-stroke')]),
    ],
  )

// PANEL / STATUS BADGE
//
// Border and text color are left to the call site (paired together, e.g.
// `border-danger text-danger`) since a shared class carrying its own
// border-stroke would otherwise compete with a per-use override at equal
// Tailwind specificity.
export const panelClass = 'border-2 bg-panel shadow-brutal-sm'
