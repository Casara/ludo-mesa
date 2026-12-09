# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
the versioning follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- The first version: a Ludo board for playing with a real die. Tap the
  number rolled, see the movable pieces and their destinations, tap to
  move.
- A footer with the author and the license, linking to the source code.
- Every option of the rules manual, the presets Clássico brasileiro,
  Dinâmico and Turbo, and custom rules.
- Automatic pass when no piece can move, unlimited undo, the game saved
  after every move and validated when reopened.
- Play on after the winner (or stop at the winner), the ranking in order of
  finishing and the highlights of the game.
- Sharing the app and a game's result; a link preview image.
- Light, dark and system themes; installable PWA that works offline and
  keeps the screen on.
- `design/ludo-mesa.figcraft`, every screen in both themes, rebuilt from
  the code; screenshots of every screen in both READMEs.

### Changed

- A player who cannot move with any number (every piece stuck behind a
  tower, say) has the turn passed without rolling, recorded in the log,
  until they can move. Undo takes it back with the move that caused it.
  Saved games move to version 2; version 1 saves still load.
- Each piece on the board shows its number, the one the moves and the log
  use ("Peão 2: anda 3"), so it can be found at a glance.

### Fixed

- Pieces of one player on the same square: the lowest number, the one a
  move takes, is now drawn on top. The others showed over it and covered
  its tap area, so tapping the stack could do nothing.

### Security

- `glob` 14 under `workbox-build`, through an npm override, instead of the
  `glob` 11 and `minimatch` 10 with moderate advisories that it asks for.
  Build-time only: nothing from them reached the site.
