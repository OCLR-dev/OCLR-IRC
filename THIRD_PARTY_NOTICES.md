# Liru application icon artwork

Liru (莉露 / LR娘) character design by JerrYamada, adopted as the OCLR mascot.
Source and reference sheets: <https://oclr.org/wiki/liru> (v1.2.1).
Original and adapted icon artwork: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The OCLR IRC adaptation uses a new AI-assisted portrait composition, simplified
menu-bar silhouette and platform-specific formats. See
`resources/icons/LICENSE.txt` in the application for attribution and changes.
This artwork is separately licensed from the MIT application source code.

# OCLR-website shared referee modules

This distribution includes derived code from OCLR-website PR #409, commit
`1abbab1ddd981025249af727d748e70e23b9096b`:
<https://github.com/OCLR-dev/OCLR-website/pull/409>.
The event projection/model was additionally refreshed from OCLR-website commit
`bbf0300555fb80a78a6a16e4ceee9c6a5a329bea` for repeated Mod Ban rules.
The scoring-rules excerpt, command builder and event projection retain this license:

MIT License

Copyright (c) 2026 Emik

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Installed dependencies, including Zod, Electron, React and HeroUI, retain their
respective license notices in the installed packages.

Network proxy transport uses [socks](https://github.com/JoshGlazebrook/socks)
and [Undici](https://github.com/nodejs/undici), both MIT. Their license notices
are retained in the installed packages.

Windows application updates use [electron-updater](https://github.com/electron-userland/electron-builder) (MIT). macOS application updates use [Sparkle 2.10.1](https://github.com/sparkle-project/Sparkle/releases/tag/2.10.1). The Sparkle license and third-party notices ship as `Sparkle-LICENSE.txt` in the macOS app bundle.

## Localization

The application uses i18next 26.5.12 and react-i18next 17.1.9 (MIT), with their installed license notices retained in the distribution. The authored Simplified Chinese catalog was initially converted using OpenCC JS 1.4.2 (MIT AND Apache-2.0) during development and adapted for UI terminology. The converter is not bundled or applied to user content.

## Installer tooling

Windows installers are built from the existing packaged application with electron-builder 26.18.0 (MIT), Copyright (c) 2015 Loopline Systems. The build dependency is pinned in package-lock.json; its installed MIT license is retained. Source: <https://github.com/electron-userland/electron-builder>.

The unmodified NSIS installer engine and compression components retain their respective licenses (zlib/libpng, bzip2, and CPL 1.0 with the NSIS LZMA linking exception). Copyright (C) 1999–2026 NSIS Contributors. License terms and source downloads: <https://nsis.sourceforge.io/License> and <https://nsis.sourceforge.io/Download>. The OCLR application remains separately MIT licensed; these components are not authored by OCLR. macOS disk images are created with the operating system's native tooling.

The NSIS StdUtils plugin, Copyright (C) 2004–2018 LoRd_MuldeR, is LGPL 2.1 or later. Complete NSIS/CPL, LGPL 2.1 and builder MIT license texts and source locations are included in licenses/INSTALLER-LICENSES.txt and copied beside the packaged application and into the DMG.

Linux AppImages are built with [appimagetool 1.9.1](https://github.com/AppImage/appimagetool/tree/1.9.1) (MIT). Each AppImage contains the unmodified [Type 2 runtime, release 20251108](https://github.com/AppImage/type2-runtime/tree/20251108). The upstream source tree contains the runtime, its build instructions and sources for the statically linked libraries. The upstream license and component notices ship as `app/APPIMAGE-RUNTIME-LICENSE.txt` in the AppImage and are recorded in [licenses/APPIMAGE-RUNTIME-LICENSE.txt](licenses/APPIMAGE-RUNTIME-LICENSE.txt).

The local IRC connection uses [ws](https://github.com/websockets/ws) under its MIT license. Saved BP and score notice generation uses the website modules at commit `0ef15d76` under the license above.
