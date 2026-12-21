import { Option } from 'effect'
import { type Html, type HtmlBuilder, createLazy } from 'foldkit/html'

import { COLOUR_COUNT_CHOICES, FABRIC_COUNT_CHOICES } from '../constant'
import { CONVERTER_CONFIG } from '../converter/config'
import type { Palette } from '../converter/model'
import { Message } from '../message'
import type { Model } from '../model'
import { colourToHexString } from '../palette'
import {
  buttonClass,
  fieldLabelView,
  inputClass,
  sectionHeaderView,
  selectableButtonClass,
} from './ui'

const sectionClass = 'flex flex-col gap-3'

// Each sidebar section is memoized with createLazy: a section only rebuilds
// when one of its own dependencies changes by value/reference, so messages
// that touch unrelated Model fields skip both VNode construction and DOM
// diffing for the rest of the sidebar. Arguments must be reference-stable
// (Model updates are structurally shared, so unchanged fields qualify).

const paletteSectionView = (
  h: HtmlBuilder<Message>,
  activePalette: Palette | undefined,
  paletteMode: Model['paletteMode'],
  colourCount: number,
  maybeCustomPalette: Model['maybeCustomPalette'],
  customColourDraft: string,
): Html =>
  h.section(
    [h.Class(sectionClass)],
    [
      sectionHeaderView(h, 'Palette'),

      h.div(
        [h.Class('grid grid-cols-2 gap-2')],
        [
          h.button(
            [
              h.OnClick(Message.ChangedPaletteMode({ mode: 'from-image' })),
              h.Class(
                `${selectableButtonClass(paletteMode === 'from-image', 'sm')} w-full`,
              ),
            ],
            ['From image'],
          ),
          h.button(
            [
              h.OnClick(Message.ChangedPaletteMode({ mode: 'custom' })),
              h.Class(
                `${selectableButtonClass(paletteMode === 'custom', 'sm')} w-full`,
              ),
            ],
            ['Custom'],
          ),
        ],
      ),

      paletteMode === 'from-image'
        ? h.div(
            [h.Class('grid grid-cols-5 gap-2')],
            [
              ...COLOUR_COUNT_CHOICES.map(count =>
                h.button(
                  [
                    h.OnClick(Message.ChangedColourCount({ value: count })),
                    h.Class(
                      selectableButtonClass(colourCount === count, 'chip'),
                    ),
                  ],
                  [String(count)],
                ),
              ),
            ],
          )
        : customPaletteEditorView(h, maybeCustomPalette, customColourDraft),

      activePalette === undefined
        ? h.empty
        : h.div(
            [h.Class('grid grid-cols-8 gap-1')],
            [
              ...activePalette.entries.map((entry, index) =>
                h.div(
                  [
                    h.Class(
                      'flex aspect-square items-center justify-center border-2 border-stroke text-[10px] font-semibold text-white/90',
                    ),
                    h.Style({
                      backgroundColor: colourToHexString(entry.colour),
                    }),
                    h.Title(`${entry.name} (${entry.number})`),
                  ],
                  [String(index + 1)],
                ),
              ),
            ],
          ),
    ],
  )

const customPaletteEditorView = (
  h: HtmlBuilder<Message>,
  maybeCustomPalette: Model['maybeCustomPalette'],
  customColourDraft: string,
): Html => {
  const isAtColourCap = Option.exists(
    maybeCustomPalette,
    palette => palette.entries.length >= CONVERTER_CONFIG.max_colours,
  )
  return h.div(
    [h.Class('flex flex-col gap-2')],
    [
      Option.match(maybeCustomPalette, {
        onNone: () =>
          h.p([h.Class('text-caption text-muted')], ['No custom colours yet.']),
        onSome: palette =>
          h.ul(
            [h.Class('flex flex-col gap-1.5')],
            [
              ...palette.entries.map((entry, index) =>
                h.li(
                  [h.Class('flex items-center gap-1.5')],
                  [
                    h.input([
                      h.Attribute('type', 'color'),
                      h.Attribute('aria-label', `Edit colour ${index + 1}`),
                      h.Value(colourToHexString(entry.colour)),
                      h.Class(
                        'size-9 shrink-0 cursor-pointer border-2 border-stroke bg-panel p-0.5',
                      ),
                      h.OnInput(value =>
                        Message.EditedCustomColour({ index, hex: value }),
                      ),
                    ]),
                    h.span(
                      [
                        h.Class(
                          'min-w-0 flex-1 truncate text-caption text-muted',
                        ),
                      ],
                      [`${entry.name} · ${entry.number}`],
                    ),
                    h.button(
                      [
                        h.OnClick(
                          Message.MovedCustomColour({ index, delta: -1 }),
                        ),
                        h.AriaLabel(`Move colour ${index + 1} up`),
                        h.Disabled(index === 0),
                        h.Class(buttonClass('outline', 'icon')),
                      ],
                      ['↑'],
                    ),
                    h.button(
                      [
                        h.OnClick(
                          Message.MovedCustomColour({ index, delta: 1 }),
                        ),
                        h.AriaLabel(`Move colour ${index + 1} down`),
                        h.Disabled(index === palette.entries.length - 1),
                        h.Class(buttonClass('outline', 'icon')),
                      ],
                      ['↓'],
                    ),
                    h.button(
                      [
                        h.OnClick(Message.RemovedCustomColour({ index })),
                        h.AriaLabel(`Remove colour ${index + 1}`),
                        h.Class(buttonClass('danger', 'icon')),
                      ],
                      ['×'],
                    ),
                  ],
                ),
              ),
            ],
          ),
      }),
      h.div(
        [h.Class('flex items-center gap-2')],
        [
          h.input([
            h.Attribute('type', 'color'),
            h.Attribute('aria-label', 'New colour'),
            h.Value(customColourDraft),
            h.Class(
              'size-9 shrink-0 cursor-pointer border-2 border-stroke bg-panel p-0.5',
            ),
            h.OnInput(value => Message.UpdatedColourDraft({ value })),
          ]),
          h.button(
            [
              h.OnClick(Message.AddedCustomColour({ hex: customColourDraft })),
              h.Disabled(isAtColourCap),
              h.Class(`${buttonClass('dark', 'sm')} flex-1`),
            ],
            ['Add colour'],
          ),
        ],
      ),
    ],
  )
}

const ditheringSectionView = (
  h: HtmlBuilder<Message>,
  dithering: Model['dithering'],
): Html =>
  h.section(
    [h.Class(sectionClass)],
    [
      sectionHeaderView(h, 'Dithering'),
      h.div(
        [h.Class('grid grid-cols-2 gap-2')],
        [
          h.button(
            [
              h.OnClick(Message.ChangedDithering({ algorithm: 'None' })),
              h.Class(
                `${selectableButtonClass(dithering === 'None', 'sm')} w-full`,
              ),
            ],
            ['None'],
          ),
          h.button(
            [
              h.OnClick(
                Message.ChangedDithering({ algorithm: 'FloydSteinberg' }),
              ),
              h.Class(
                `${selectableButtonClass(dithering === 'FloydSteinberg', 'sm')} w-full`,
              ),
            ],
            ['Floyd-Steinberg'],
          ),
        ],
      ),
    ],
  )

const patternSectionView = (
  h: HtmlBuilder<Message>,
  targetSide: Model['targetSide'],
  targetStitches: number,
  fabricCount: number,
): Html =>
  h.section(
    [h.Class(sectionClass)],
    [
      sectionHeaderView(h, 'Pattern'),

      h.div(
        [h.Class('flex flex-col gap-1.5')],
        [
          fieldLabelView(h, 'Fit'),
          h.div(
            [h.Class('grid grid-cols-2 gap-2')],
            [
              h.button(
                [
                  h.OnClick(Message.ChangedTargetSide({ side: 'width' })),
                  h.Class(
                    selectableButtonClass(targetSide === 'width', 'chip'),
                  ),
                ],
                ['By width'],
              ),
              h.button(
                [
                  h.OnClick(Message.ChangedTargetSide({ side: 'height' })),
                  h.Class(
                    selectableButtonClass(targetSide === 'height', 'chip'),
                  ),
                ],
                ['By height'],
              ),
            ],
          ),
        ],
      ),

      h.label(
        [h.Class('flex flex-col gap-1.5')],
        [
          fieldLabelView(h, 'Stitches'),
          h.input([
            h.Attribute('type', 'number'),
            h.Min('1'),
            h.Max('500'),
            h.Step('1'),
            h.Value(String(targetStitches)),
            h.Class(inputClass()),
            h.OnChange(value =>
              Message.ChangedTargetStitches({
                value: Number.parseInt(value, 10) || 0,
              }),
            ),
          ]),
        ],
      ),

      h.div(
        [h.Class('flex flex-col gap-1.5')],
        [
          fieldLabelView(h, 'Fabric'),
          h.div(
            [h.Class('grid grid-cols-4 gap-1.5')],
            [
              ...FABRIC_COUNT_CHOICES.map(count =>
                h.button(
                  [
                    h.OnClick(Message.ChangedFabricCount({ value: count })),
                    h.Class(
                      selectableButtonClass(fabricCount === count, 'chip'),
                    ),
                  ],
                  [`${count}-ct`],
                ),
              ),
            ],
          ),
        ],
      ),

      h.button(
        [
          h.OnClick(Message.ClickedGenerate()),
          h.Class(`${buttonClass('primary', 'md')} w-full`),
        ],
        ['Generate pattern'],
      ),
    ],
  )

const infoSectionView = (
  h: HtmlBuilder<Message>,
  preview: Model['preview'],
): Html => {
  if (preview._tag !== 'Ready') {
    return h.empty
  }
  const { summary } = preview
  return h.section(
    [h.Class(`${sectionClass} border-2 border-stroke bg-sunken p-3`)],
    [
      sectionHeaderView(h, 'Result'),
      h.dl(
        [h.Class('flex flex-col gap-1')],
        [
          h.div(
            [h.Class('flex justify-between')],
            [
              h.dt([h.Class('text-caption text-muted')], ['Grid']),
              h.dd(
                [h.Class('text-caption text-ink')],
                [
                  `${summary.stitchDimensions.width} × ${summary.stitchDimensions.height} stitches`,
                ],
              ),
            ],
          ),
          h.div(
            [h.Class('flex justify-between')],
            [
              h.dt([h.Class('text-caption text-muted')], ['Finished']),
              h.dd(
                [h.Class('text-caption text-ink')],
                [
                  `${summary.finishedDimensions.widthIn.toFixed(1)} × ${summary.finishedDimensions.heightIn.toFixed(1)} in`,
                ],
              ),
            ],
          ),
          h.div(
            [h.Class('flex justify-between')],
            [
              h.dt([h.Class('text-caption text-muted')], ['Colours']),
              h.dd(
                [h.Class('text-caption text-ink')],
                [String(summary.palette.entries.length)],
              ),
            ],
          ),
          h.div(
            [h.Class('flex justify-between')],
            [
              h.dt([h.Class('text-caption text-muted')], ['Total stitches']),
              h.dd(
                [h.Class('text-caption text-ink')],
                [
                  String(
                    summary.stitchDimensions.width *
                      summary.stitchDimensions.height,
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  )
}

const pdfSectionView = (
  h: HtmlBuilder<Message>,
  title: string,
  pdf: Model['pdf'],
  canExport: boolean,
): Html =>
  h.section(
    [h.Class(sectionClass)],
    [
      sectionHeaderView(h, 'Printable PDF'),
      h.input([
        h.Attribute('type', 'text'),
        h.Placeholder('Pattern title'),
        h.Value(title),
        h.Class(inputClass()),
        h.OnInput(value => Message.UpdatedTitle({ value })),
      ]),
      h.button(
        [
          h.OnClick(Message.ClickedExportPdf()),
          h.Disabled(!canExport),
          h.Class(`${buttonClass('dark', 'md')} w-full`),
        ],
        [pdf._tag === 'Working' ? 'Generating PDF…' : 'Download PDF'],
      ),
      pdf._tag === 'Failed'
        ? h.p([h.Class('text-caption text-danger')], [pdf.reason])
        : h.empty,
    ],
  )

const paletteSectionLazy = createLazy()
const ditheringSectionLazy = createLazy()
const patternSectionLazy = createLazy()
const infoSectionLazy = createLazy()
const pdfSectionLazy = createLazy()

export const sidebarView = (model: Model, h: HtmlBuilder<Message>): Html =>
  h.aside(
    [
      h.Class(
        'flex w-full flex-col gap-6 overflow-y-auto border-t-2 border-stroke bg-panel p-4 md:w-80 md:border-t-0 md:border-l-2',
      ),
    ],
    [
      paletteSectionLazy(paletteSectionView, [
        h,
        model.preview._tag === 'Ready'
          ? model.preview.summary.palette
          : undefined,
        model.paletteMode,
        model.colourCount,
        model.maybeCustomPalette,
        model.customColourDraft,
      ]),
      ditheringSectionLazy(ditheringSectionView, [h, model.dithering]),
      patternSectionLazy(patternSectionView, [
        h,
        model.targetSide,
        model.targetStitches,
        model.fabricCount,
      ]),
      infoSectionLazy(infoSectionView, [h, model.preview]),
      pdfSectionLazy(pdfSectionView, [
        h,
        model.title,
        model.pdf,
        model.preview._tag === 'Ready' && model.pdf._tag !== 'Working',
      ]),
    ],
  )
