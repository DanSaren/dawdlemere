<div align="center">

<img src="public/icon.svg" width="96" alt="">

# Dawdlemere

**An unhurried role-playing game for the corner of your screen.**

[Play in your browser](https://dansaren.github.io/dawdlemere/) &nbsp;·&nbsp;
[Download](https://github.com/DanSaren/dawdlemere/releases/latest) &nbsp;·&nbsp;
[Run it in Docker](#install)

[![check](https://github.com/DanSaren/dawdlemere/actions/workflows/check.yml/badge.svg)](https://github.com/DanSaren/dawdlemere/actions/workflows/check.yml)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-7a4f37)](LICENSE)

<img src="docs/road.png" width="820" alt="The hero in the woods of Tanglewood, with three Mothlamps about, and the map of the world beside them">

</div>

Five bells used to keep time around the mere. Something took their voices, and nobody has been in a hurry since.
Your hero sets out to get them back. You can watch, help, or get on with your work.

## The game

- **It plays while you do something else.** The hero fights, fishes, fells and forges on their own while the game runs
  in a corner of your screen. Close it and the world waits: everything is as you left it.
- **It is better when you look.** Guardians draw breath before a heavy blow: raise your shield in time and they
  stagger. Crops picked by hand are worth more. Wisps drift past and pay whoever catches them.
- **There is always a bigger tree.** Twelve skills to level 99 and ten tiers of everything. Work that has become easy
  teaches less and less, so the next wood, the next metal and the next road are always worth the walk. Along the way
  every skill teaches tricks of its own, from nests in the trees to a scarecrow with ambitions.
- **Gear matters.** Eighteen kinds of weapon, armour and jewel in ten metals. Good armour asks for Defence, staves and
  robes for Magic, and all of it for somebody who mined the ore. Enchant it, or take it apart for the next piece.
- **Two ways to fight.** Up close, in metal, or from afar with a staff: ten spells, one for each kind of rune, that hit
  harder than any blade and leave you in nothing but a robe. Every kind of weapon has arts of its own.
- **Some of them have names.** Now and then an elite turns up: rare, tough, and carrying things nobody else does.
- **Dungeons change the world.** Each of the five hides a treasure that is an ability in a fight and a key outside:
  that cracked boulder on the very first road has been waiting for your bombs.
- **The village is yours to build**, out of the wood and metal you bring home. Feed the houses from your own field and
  they work twice as hard. Every one of them helps you out there.
- **Not everything is explained.** Treasure maps, songs for a reed pipe, things hidden in the scenery, and deeds that
  nobody tells you to do. Ask the villagers. Leave the hens alone.

<p align="center"><img src="docs/skills.png" width="49%" alt="Twelve skills, and the waters to fish in"> <img src="docs/elite.png" width="49%" alt="An elite has turned up"></p>
<p align="center"><img src="docs/magic.png" width="49%" alt="A mage in red has just set somebody alight from a safe distance"> <img src="docs/guardian.png" width="49%" alt="Nan Longlegs, guardian of the Hollow Oak"></p>
<p align="center"><img src="docs/village.png" width="49%" alt="A village with nine houses, and room for one more"></p>

The small button on the picture folds the game down to a little window. On Windows and X11 the desktop app keeps that
window on top of the others. Wayland leaves that choice to you: look for _Always on top_ in the menu of the title bar.

<p align="center"><img src="docs/mini.png" width="300" alt="The small window: picture, hearts, purse and abilities"></p>

| Key          |                                             |
| ------------ | ------------------------------------------- |
| `Space`, `1` | Raise the shield                            |
| `2` to `0`   | Use an ability yourself, half as hard again |
| `P`          | Take out the reed pipe; `1` to `5` play it  |
| `Esc`        | Leave the small window                      |

## Install

**Windows** (10 or 11): download
[Dawdlemere-windows-setup.exe](https://github.com/DanSaren/dawdlemere/releases/latest/download/Dawdlemere-windows-setup.exe)
and open it. It installs for your user, without administrator rights. The installer is not signed, so Windows may show
a blue "protected your PC" box: choose _More info_, then _Run anyway_.

**Linux** (any distribution, x86_64):

```sh
curl -fsSL https://raw.githubusercontent.com/DanSaren/dawdlemere/main/install.sh | sh
```

This puts the game in your home folder and your menu. Run it again to update, or `dawdlemere --uninstall` to remove
it. There are also `.AppImage`, `.deb` and `.rpm` files on the
[releases page](https://github.com/DanSaren/dawdlemere/releases/latest).

**Docker**, to host it yourself:

```sh
docker build -t dawdlemere https://github.com/DanSaren/dawdlemere.git
docker run -d --restart unless-stopped -p 8080:8080 dawdlemere
```

Then open <http://localhost:8080>. With the repository at hand, `docker compose up -d` does the same.

**Anything else**: the [web version](https://dansaren.github.io/dawdlemere/) works offline after the first visit. On
the releases page, `dawdlemere.html` is the whole game in one file: open it from disk, or put it on any website, for
example in an `<iframe>`.

Your progress is kept on your own machine. _Settings, Copy my save_ gives you a line of text to carry it to another.

## Build it yourself

You need [Node.js](https://nodejs.org) 22.18 or newer. Nothing else is needed for the web version.

```sh
npm install
npm run dev        # play at http://localhost:5174 while you change things
npm run build      # the website, in dist/
npm run desktop    # the desktop app; needs Rust and the Tauri prerequisites
```

How it is put together, and how to add a creature, a place or a storied sword: [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

The game, its code and its pictures are under the [MIT licence](LICENSE). The fonts are Jersey 10 and a version of
Jacquard 12 with a new T, both under the [Open Font License](licenses/).
