import { Option } from 'effect'
import type { Html, HtmlBuilder } from 'foldkit/html'

import { PREVIEW_HOST_ID } from '../constant'
import { Message } from '../message'
import type { Model } from '../model'
import { PreviewStatus, SourceState } from '../model'
import { MountPreview } from '../rendering/pixi/mountPreview'
import { buttonClass, panelClass } from './ui'

export const filePickerView = (
  label: string,
  inputId: string,
  h: HtmlBuilder<Message>,
): Html =>
  h.label(
    [
      h.Attribute('for', inputId),
      h.Class(`${buttonClass('primary', 'md')} cursor-pointer`),
    ],
    [
      h.span([], [label]),
      h.input([
        h.Id(inputId),
        h.Class('hidden'),
        h.Attribute('type', 'file'),
        h.Attribute('accept', 'image/jpeg,image/png,image/webp'),
        h.OnFileChange(files => Message.SelectedLocalImage({ files })),
      ]),
    ],
  )

const noSourceView = (h: HtmlBuilder<Message>): Html =>
  h.div(
    [
      h.Class(
        'absolute inset-0 flex flex-col items-center justify-center gap-4 bg-sunken text-ink',
      ),
    ],
    [
      h.p(
        [h.Class('font-display text-h2 text-ink')],
        ['Turn a photo into a cross-stitch pattern'],
      ),
      h.p(
        [h.Class('text-body text-muted')],
        ['Everything runs locally in your browser. Nothing is uploaded.'],
      ),
      filePickerView('Choose an image', 'atomsphere-image-input-empty', h),
    ],
  )

const loadingSourceView = (h: HtmlBuilder<Message>): Html =>
  h.div(
    [
      h.Class(
        'absolute inset-0 flex items-center justify-center bg-sunken text-muted',
      ),
    ],
    [h.p([h.Class('text-body')], ['Decoding image…'])],
  )

const failedSourceView = (reason: string, h: HtmlBuilder<Message>): Html =>
  h.div(
    [
      h.Class(
        'absolute inset-0 flex flex-col items-center justify-center gap-4 bg-sunken',
      ),
    ],
    [
      h.p([h.Class('text-body text-danger')], [reason]),
      filePickerView('Try another image', 'atomsphere-image-input-failed', h),
    ],
  )

const canvasHostView = (model: Model, h: HtmlBuilder<Message>): Html =>
  h.div(
    [h.Class('absolute inset-0 overflow-hidden')],
    [
      h.div([
        h.Id(PREVIEW_HOST_ID),
        h.Class('absolute inset-0'),
        h.AriaLabel('Pattern preview canvas'),
        h.OnMount(MountPreview({ hostId: PREVIEW_HOST_ID })),
      ]),
      previewOverlayView(model, h),
    ],
  )

const previewOverlayView = (model: Model, h: HtmlBuilder<Message>): Html =>
  h.div(
    [
      h.Class(
        'pointer-events-none absolute inset-0 flex flex-col justify-between p-3',
      ),
    ],
    [
      h.div(
        [h.Class('flex items-start justify-between gap-2')],
        [
          h.div(
            [h.Class('flex flex-col gap-2')],
            [
              PreviewStatus.match(model.preview, {
                AwaitingSource: () => h.empty,
                Ready: () => h.empty,
                Failed: ({ reason }) =>
                  h.div(
                    [
                      h.Class(
                        `${panelClass} pointer-events-auto border-danger px-3 py-2 text-caption text-danger`,
                      ),
                    ],
                    [reason],
                  ),
                Processing: () =>
                  h.div(
                    [
                      h.Class(
                        `${panelClass} border-stroke bg-inverse px-3 py-1.5 text-caption text-ink-inverse`,
                      ),
                    ],
                    ['Rendering pattern…'],
                  ),
              }),
              model.preview._tag === 'Ready'
                ? Option.match(model.maybePipelineError, {
                    onNone: () => h.empty,
                    onSome: reason =>
                      h.div(
                        [
                          h.Class(
                            `${panelClass} pointer-events-auto border-warning px-3 py-2 text-caption text-ink`,
                          ),
                        ],
                        [`Latest change could not be applied: ${reason}`],
                      ),
                  })
                : h.empty,
              Option.match(model.maybeStitchSelection, {
                onNone: () => h.empty,
                onSome: selection =>
                  h.div(
                    [
                      h.Class(
                        `${panelClass} pointer-events-auto flex items-center gap-2 border-stroke px-3 py-2 text-caption text-ink`,
                      ),
                    ],
                    [
                      h.span([
                        h.Class('inline-block size-4 border-2 border-stroke'),
                        h.Style({ backgroundColor: selection.hex }),
                      ]),
                      h.span(
                        [],
                        [
                          `Row ${selection.y}, col ${selection.x} · ${selection.symbol} · ${selection.flossName} (${selection.flossNumber})`,
                        ],
                      ),
                    ],
                  ),
              }),
            ],
          ),
          h.div(
            [h.Class('flex items-center gap-2')],
            [
              h.button(
                [
                  h.OnClick(Message.ClickedZoomOut()),
                  h.AriaLabel('Zoom out'),
                  h.Class(
                    `${buttonClass('outline', 'icon')} pointer-events-auto`,
                  ),
                ],
                ['−'],
              ),
              h.span(
                [
                  h.Class(
                    `${panelClass} pointer-events-auto flex h-9 w-16 items-center justify-center border-stroke font-display text-pixel tabular-nums text-ink`,
                  ),
                ],
                [`${model.previewZoom}%`],
              ),
              h.button(
                [
                  h.OnClick(Message.ClickedZoomIn()),
                  h.AriaLabel('Zoom in'),
                  h.Class(
                    `${buttonClass('outline', 'icon')} pointer-events-auto`,
                  ),
                ],
                ['+'],
              ),
              h.button(
                [
                  h.OnClick(Message.ClickedFitPreview()),
                  h.AriaLabel('Zoom to fit'),
                  h.Class(
                    `${buttonClass('outline', 'sm')} pointer-events-auto`,
                  ),
                ],
                ['Fit'],
              ),
            ],
          ),
        ],
      ),
    ],
  )

export const previewView = (model: Model, h: HtmlBuilder<Message>): Html =>
  h.div(
    [
      h.Class(
        'relative h-[55vh] min-h-72 border-b-2 border-stroke bg-sunken md:h-auto md:min-h-0 md:flex-1 md:border-b-0',
      ),
    ],
    [
      // The canvas host stays mounted across source states: replacing it
      // would destroy and recreate the whole Pixi/WebGL stack on every new
      // image (and reset the zoom). The state views render as overlays on
      // top of it.
      canvasHostView(model, h),
      SourceState.match(model.source, {
        NoSource: () => noSourceView(h),
        Loading: () => loadingSourceView(h),
        Failed: ({ reason }) => failedSourceView(reason, h),
        Ready: () => h.empty,
      }),
    ],
  )
