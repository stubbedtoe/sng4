import type { Html, HtmlBuilder } from 'foldkit/html'

import { Message } from '../message'
import type { Model } from '../model'
import { filePickerView } from './preview'
import { buttonClass, selectableButtonClass } from './ui'

const previewModeToggleView = (
  h: HtmlBuilder<Message>,
  previewMode: Model['previewMode'],
): Html =>
  h.div(
    [h.Class('flex gap-2')],
    [
      h.button(
        [
          h.OnClick(Message.ClickedPreviewMode({ mode: 'source' })),
          h.AriaLabel('Show source image'),
          h.Class(selectableButtonClass(previewMode === 'source', 'sm')),
        ],
        ['Source'],
      ),
      h.button(
        [
          h.OnClick(Message.ClickedPreviewMode({ mode: 'pattern' })),
          h.AriaLabel('Show stitch pattern'),
          h.Class(selectableButtonClass(previewMode === 'pattern', 'sm')),
        ],
        ['Pattern'],
      ),
    ],
  )

export const toolbarView = (
  h: HtmlBuilder<Message>,
  source: Model['source'],
  previewMode: Model['previewMode'],
): Html =>
  h.header(
    [
      h.Class(
        'flex flex-wrap items-center gap-3 border-b-2 border-stroke bg-panel px-4 py-3',
      ),
    ],
    [
      h.div(
        [h.Class('mr-auto flex items-baseline gap-3')],
        [
          h.h1(
            [h.Class('glitch-text font-display text-display text-ink')],
            ['Atomsphere'],
          ),
          h.span(
            [h.Class('hidden text-caption text-muted sm:inline')],
            ['image to cross-stitch'],
          ),
        ],
      ),
      source._tag === 'NoSource'
        ? filePickerView('Choose an image', 'atomsphere-image-input', h)
        : source._tag === 'Loading'
          ? h.span([h.Class('text-caption text-muted')], ['Decoding…'])
          : source._tag === 'Failed'
            ? filePickerView(
                'Choose an image',
                'atomsphere-image-input-failed-toolbar',
                h,
              )
            : h.div(
                [h.Class('flex items-center gap-2')],
                [
                  previewModeToggleView(h, previewMode),
                  h.button(
                    [
                      h.OnClick(Message.ClickedFitPreview()),
                      h.Class(`${buttonClass('outline', 'sm')} hidden sm:inline`),
                    ],
                    ['Zoom to fit'],
                  ),
                  filePickerView(
                    'New image',
                    'atomsphere-image-input-toolbar',
                    h,
                  ),
                ],
              ),
    ],
  )
