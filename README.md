# ⏰ Dial Alarm for RayNeo iO

[日本語](README.ja.md) · [30-second video](docs/demo.mp4) · [English captions](docs/demo.en.srt)

You promised yourself a stretch break at five. Make it **17:02**. Turn the dial to 17, press, turn two slow clicks and press again.

**Keep the app open.** This is a one-off reminder for a running session. Closing the app discards the alarm. If the phone suspends the app, the chime can be late or missed. Use your phone’s system alarm for anything time-critical.

![Simulated glasses view showing how to set 17:02, keep the alarm and dismiss it](docs/demo.gif)

*The demo uses frames from a local build, skips ahead to the alarm and plays the app’s chime in the video. The public build has not been tested through the lenses.*

## A little more time?

| On the display | Turn | Press |
| --- | --- | --- |
| Choose hour | Left or right to change the hour | Choose minutes |
| Choose minute | Slowly for 1 minute, quickly for 5 | Set this time |
| Alarm set | Right to see the cancel option | Edit the time |
| Cancel alarm? | Left to keep the alarm | Cancel it |
| Time to go! | — | Dismiss |

The dial starts at the next full hour on the paired phone’s local clock. Check **Today** or **Tomorrow** before confirming. Your existing reminder stays active while you edit it. At the set time the display inverts and the app asks your phone to play a short chime. Check the phone volume first.

## Build your own

1. Install Node.js 24.x (24.11 or later) with npm. Download or clone this repository and open its folder.
2. Run the two commands below. The build uses the SDK’s local development signature.
3. Open **Import RPK** in the developer tools of a compatible RayNeo companion app and choose `build/dial-alarm.rpk`. See [RayNeo’s developer portal](https://open.rayneo.com/) for setup.

```sh
npm ci
npm run verify
```

For Japanese, change `japanese` to `true` in [src/language.ts](src/language.ts) and run `npm run verify` again.

The tests cover all 1,440 minute choices, midnight, changing and canceling an alarm, and repeated input. A simulated host replays the signed package, checks the phone audio request and exercises the sound error screen. For the dial tests alone, use `npm test` with Node.js 24.

## What stays on your phone

The alarm lives in memory. This standalone edition has no relay, speech input, external hosts or extra permission requests. It cannot schedule a background Android alarm. The repository includes source and demo media only.

[MIT](LICENSE) covers the original work in this repository. The [RayNeo SDK](https://www.npmjs.com/package/@rayneo/rapp-pack) and other dependencies are installed separately under their own terms. Independent project, unaffiliated with RayNeo.
