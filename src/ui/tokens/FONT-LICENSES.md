# Font licences

All three typefaces are self-hosted from npm packages published by Fontsource. Vite copies the WOFF2 files into the build, so no font request leaves the site. Each package carries the full licence text in its `LICENSE` file under `node_modules/@fontsource-variable/`.

| Family (CSS name)                              | Package and version                           | Licence                   | Copyright                                                                           |
| ---------------------------------------------- | --------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------- |
| Manrope (`Manrope Variable`)                   | `@fontsource-variable/manrope` 5.3.2          | SIL Open Font License 1.1 | Copyright 2019 The Manrope Project Authors (https://github.com/googlefonts/manrope) |
| Inter (`Inter Variable`)                       | `@fontsource-variable/inter` 5.3.2            | SIL Open Font License 1.1 | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)            |
| Noto Sans Arabic (`Noto Sans Arabic Variable`) | `@fontsource-variable/noto-sans-arabic` 5.3.1 | SIL Open Font License 1.1 | Copyright 2022 The Noto Project Authors (https://github.com/notofonts/arabic)       |

The OFL allows use, bundling and redistribution with software, including commercial use. The fonts may not be sold on their own, and modified versions may not use the reserved font names. Keep this file and the package licences with any distribution of the built site.

Only the weight axis files (`wght.css`) are imported. Each file covers one Unicode range, so browsers download only the scripts a page uses.
