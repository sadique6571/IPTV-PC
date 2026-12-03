# IPTV Desktop SignPath application draft

## Application text

I’m Sadique Sadiq, the maintainer of IPTV Desktop. I’m requesting free open-source Authenticode signing for a Windows app that plays internet TV and video. It supports M3U playlists, favorites, channel ordering, subtitles, playback quality selection and Continue Watching. The Windows setup wizard installs the application and creates Desktop and Start Menu shortcuts.

- **Contact** — Sadique Sadiq, sadique6571@gmail.com, GitHub `sadique6571`.
- **Source and build** — [IPTV Desktop on GitHub](https://github.com/sadique6571/IPTV-PC) and the repository’s GitHub Actions workflow. The project-authored code is being released under MIT.
- **Release history** — The app has public portable Windows releases. The assisted NSIS installer is a new distribution format. Can the portable release history satisfy the prior-release requirement for signing the new installer? [Existing releases](https://github.com/sadique6571/IPTV-PC/releases)
- **Signing request** — Sign the project’s Windows application executable and the completed x64 NSIS setup executable. The app executable is signed before it is packaged. Third-party binaries retain their upstream signatures where present. The workflow checks the publisher and regenerates the hashes and block map from the signed installer before preparing a GitHub release draft.
- **Project roles** — Sadique Sadiq is the repository owner, maintainer, reviewer and release-signing approver.
- **Privacy** — The app stores preferences and viewing progress on the PC. It contacts GitHub for update checks and the selected media or metadata providers to load content. The bundled playlist begins playback when the app opens. [Project documentation](https://github.com/sadique6571/IPTV-PC#privacy)

## Before submitting

1. Review the third-party notices, the bundled channel list and channel logos, and the MovieBox integration. Confirm redistribution rights and whether the upstream mobile signing material in the code and API notes can be redistributed. Confirm the exact FFmpeg corresponding source and build materials that will accompany the release. [Third-party notices](third-party-notices.md)
2. Merge the reviewed MIT license, policy, and workflow into the public repository. Sign in to SignPath, enable MFA on SignPath and GitHub, and submit the application. SignPath decides whether the project and existing portable releases qualify. [SignPath application](https://signpath.org/) · [Foundation requirements](https://signpath.org/terms)

## After SignPath approves the project

1. Authorize the SignPath GitHub App for `sadique6571/IPTV-PC`. In SignPath, link the GitHub trusted build system, configure the `iptv-desktop` project and use the `release-signing` policy with manual approval. Import `windows-app.xml` and `windows-setup.xml` from `.github/signpath/` with matching slugs. [GitHub setup](https://docs.signpath.io/trusted-build-systems/github)
2. Add the submitter token to GitHub Actions as the `SIGNPATH_API_TOKEN` repository secret. Set the repository variables `SIGNPATH_ORGANIZATION_ID` and `SIGNPATH_PUBLISHER_NAME` to the approved organization ID and the certificate subject or exact common name. Keep the token in GitHub Secrets.
3. Create the Git tag that matches `package.json`, for example `v1.0.5`. Approve the application and Setup requests in SignPath. The Windows workflow installs the signed setup on a hosted test runner and checks that both shortcuts point to the signed application.
4. Update the README code signing policy to say “Free code signing provided by SignPath.io, certificate by SignPath Foundation”. Verify a two-version upgrade against a test feed, then review and publish the GitHub draft as the latest stable release. Include the signed Setup EXE, its block map, and `latest.yml` together.
