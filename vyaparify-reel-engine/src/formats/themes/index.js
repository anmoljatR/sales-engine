import MinimalistPerfection from './minimalist-perfection';
import CraftedPerfection from './crafted-perfection';
import LuxuryEditorial from './luxury-editorial';
import FashionEditorial from './fashion-editorial';
import ColourSymphony from './colour-symphony';
import {RevealV1, RevealV2} from './reveal';
import FestiveEdit from './festive-edit';
import LifestyleEdit from './lifestyle-edit';

// One design per template id. Add a template's theme here to give it all static formats.
export const THEMES = {
  'minimalist-perfection': MinimalistPerfection,
  'luxury-editorial': LuxuryEditorial,
  'flagship-reveal-v2': RevealV2,
  'fashion-editorial': FashionEditorial,
  'colour-symphony': ColourSymphony,
  'flagship-reveal': RevealV1,
  'crafted-perfection': CraftedPerfection,
  'festive-edit': FestiveEdit,
  'lifestyle-edit': LifestyleEdit,
};
