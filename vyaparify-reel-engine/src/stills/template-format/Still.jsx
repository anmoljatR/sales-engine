import React from 'react';
import {FORMATS, formatSpec} from '../../formats/formats';
import {THEMES} from '../../formats/themes';

// One composition for every template and format. The template's theme supplies
// the design; this file only selects it. Props are the same input props the
// template's video receives, plus {format, slide}.
export const config = {
  id: 'template-format',
  width: 1080,
  height: 1350,
  calculateMetadata: ({props}) => {
    const {width, height} = formatSpec(FORMATS[props.format] ? props.format : 'instagram-post', props.templateId);
    return {width, height};
  },
};

export default function TemplateFormat({format = 'instagram-post', slide = 0, ...props}) {
  const Theme = THEMES[props.templateId];
  if (!Theme) return null;
  return <Theme format={format} slide={slide} {...props} />;
}
