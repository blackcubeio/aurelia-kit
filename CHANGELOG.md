# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [2.0.1] - 2026-12-31

### Changed

- `package.json` declares its keywords: `aurelia`, `aurelia2`, `custom-attributes`, `bleet`, `blackcube`.
- The peer dependency `@blackcube/aurelia-api` is required in `^2.0`.

## [2.0.0] - 2026-12-22

### Changed

- The peer dependency `@blackcube/aurelia-api` is `^2.0.0`.

### Added

- `publishToastAndAjaxify(ea, response)` and `IToastAjaxify`: the toast of a server answer published on
  `Channels.Toaster`, then its ajaxify on `Channels.Ajaxify`, for the attributes of an application that call the
  server themselves. `blak-ajaxify-trigger` and `<blak-dialog>` use it.

## [1.0.0] - 2026-12-19

Initial release.
