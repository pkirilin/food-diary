import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const layers = ['app', 'pages', 'widgets', 'features', 'entities', 'shared'];
const sliceLayers = ['widgets', 'features', 'entities'];
const sliceGroups = new Set(['features/note', 'features/product']);

const directories = path =>
  readdirSync(path, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);

export const createFsdZones = frontendDirectory => [
  ...layers.slice(1).map((layer, index) => ({
    target: `./src/${layer}`,
    from: layers.slice(0, index + 1).map(higherLayer => `./src/${higherLayer}`),
    message: 'Import from a lower layer instead.',
  })),
  ...sliceLayers.flatMap(layer =>
    directories(join(frontendDirectory, 'src', layer))
      .flatMap(slice =>
        sliceGroups.has(`${layer}/${slice}`)
          ? directories(join(frontendDirectory, 'src', layer, slice)).map(
              child => `${slice}/${child}`,
            )
          : [slice],
      )
      .map(slice => ({
        target: `./src/${layer}/${slice}`,
        from: `./src/${layer}`,
        except: [slice],
        message: 'Slices in the same layer cannot import each other.',
      })),
  ),
  {
    target: './src/features/manageNote',
    from: './src/entities/foodLog',
    message: 'Keep the legacy Food Log feature independent of the Food Log entity.',
  },
];
