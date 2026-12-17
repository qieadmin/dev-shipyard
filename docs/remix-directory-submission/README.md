# QIE plugin for Remix's directory

The plugin is already served by DevStation. This folder is what goes into a
pull request on [ethereum/remix-plugins-directory](https://github.com/ethereum/remix-plugins-directory)
(the repository Remix IDE reads; it also appears as remix-project-org/remix-plugins-directory).

| | |
| --- | --- |
| Name | qie |
| Display name | QIE Blockchain |
| Owner | QIE Blockchain |
| Plugin URL | https://devstation.qie.digital/remix-plugin |
| Profile | https://devstation.qie.digital/remix/profile.json |
| Docs | https://devstation.qie.digital/docs/remix |
| Icon | https://devstation.qie.digital/icon-192.png (PNG, not SVG) |

`profile.json` here is the file Remix's directory requires. Mandatory fields,
from Remix's publishing guide, are `name`, `displayName`, `version`, `url`,
`icon`, `location` and `documentation`. `icon.png` is the same mark, for the
pull request, if a reviewer wants the file beside the profile. Remix does not
accept an SVG icon.

## Open the pull request

1. Fork https://github.com/ethereum/remix-plugins-directory and clone the fork.
2. Create `plugins/qie/`.
3. Copy `profile.json` from this folder into `plugins/qie/profile.json`.
4. Copy `icon.png` into `plugins/qie/icon.png` only if you also change the
   profile's `icon` to a URL that serves that file. The profile as written
   points at the PNG DevStation already serves, which is what other listings
   (COTI, for example) do. Do not commit an SVG.
5. Branch, commit, and open a pull request against `master`. Title:
   `Add the QIE plugin`.
6. In the pull request say: the plugin is QIE, owned by QIE Blockchain; it
   deploys and verifies on QIE Testnet (1983) and QIE Mainnet (1990); it works
   in Remix's light and dark themes; the live URL is
   https://devstation.qie.digital/remix-plugin and the docs are
   https://devstation.qie.digital/docs/remix.
7. Remix reviews the pull request. It is listed after they merge it. Do not
   set `maintainedBy` to Remix. That label is only for plugins the Remix team
   owns.

## Try it before the listing

In Remix: Plugin manager, Connect to an external plugin, name `qie`, URL
`https://devstation.qie.digital/remix-plugin`, Iframe, Side panel. Compile a
contract, deploy on QIE Testnet, and confirm the source verifies on QIE's
explorer. Repeat once in the light theme and once in the dark theme.
