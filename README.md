# Portfolio

My personal site. It has four looks you can switch between: video game, circuits, crochet and plants.
Each one has something to play with: the game, the Game of Life behind the circuit board, a swatch to crochet and a ball of yarn, and a garden you plant yourself. Each theme also hides something from another one, and finding all four unlocks a scarf for the game character.

`index.html` is the finished site and works by itself. Open it in a browser and that's it.

## Where everything is

| Folder | What's in it |
|---|---|
| `content/` | All the words on the site |
| `themes/` | One folder per look, with its layout, styles and drawings |
| `shared/` | The theme switcher and the parts every theme uses |
| `assets/` | Fonts and pictures |
| `tests/` | Checks for overlapping text, broken themes and an unbeatable game |

## Changing something

Don't edit `index.html`, it gets replaced every time you build.

1. Change the words in `content/content.py`, or a look in `themes/`.
2. Run this from the main folder. It only needs Python 3.8 or newer.

```bash
python3 build.py
```

To also get one HTML file per theme in a `separate/` folder:

```bash
python3 build.py --separate
```

## Running the tests

These need Node. The first time only:

```bash
cd tests && npm run setup
```

Then, from the `tests` folder:

```bash
npm test
```

## Publishing

On GitHub go to Settings, then Pages, choose "Deploy from a branch", and pick `main` and `/ (root)`.

The fonts are free to use. Their licences are in `assets/fonts/licences/`.
