# Tamasha channel sources and rollback

The bundled playlist keeps the chosen Tamasha channels at the top in the agreed order. Existing channels outside that set remain available. Cricket events are tagged separately and appear only in **Cricket Events**.

## Automatic recovery

Tamasha streams use the existing source recorded in `assets/tamasha-fallbacks.json` when the Tamasha resolver fails or playback does not become healthy within 25 seconds. Geo Entertainment is the exception: its existing 720p stream is primary and Tamasha is the backup. The resolver retries the selected fallback once per playback attempt.

## Restore the previous playlist

The untouched playlist from before the Tamasha switch is preserved at `backups/original-channels-before-tamasha/channels.m3u`. To roll back all channels, replace `assets/channels.m3u` with that file and rebuild. To roll back one channel only, copy its URL from the matching key in `assets/tamasha-fallbacks.json` into its playlist entry, remove `iptv-tamasha` and `iptv-fallback` attributes, and rebuild. Keep the backup files in version control so later updates can restore the same sources.

The Android project's corresponding archived playlist is `backups/original-channels-before-tamasha/verified-channels.m3u`.
